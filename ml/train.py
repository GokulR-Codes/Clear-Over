"""Fit direct quantiles. The last 15% of hours are reserved for hindcasts and evaluation."""
import json
from pathlib import Path
import lightgbm as lgb
import numpy as np
import pandas as pd

DATA = Path("packages/forecast/data")
GROUNDS = json.loads((DATA / "grounds.json").read_text())
DISTANCE = {g["id"]: g["km"] for g in GROUNDS}
df = pd.read_csv("ml/data/hourly.csv", parse_dates=["time"]).sort_values("time")
times = df.time.drop_duplicates().to_list()
cutoffs = [times[int(len(times) * q)] for q in (0.70, 0.85)]
history = json.loads((DATA / "history.json").read_text())
features = ["pm25_lag_" + str(h) for h in [1, 2, 3, 6, 12, 24]] + [
    "pm25_roll_mean_6", "pm25_roll_std_6", "hour_sin", "hour_cos", "dow", "month",
    "wind_u", "wind_v", "temp_c", "rh_pct", "horizon_h", "station_lon"]


def examples(venue):
    key = venue["id"]
    # Reindex before shifting so an outage can never compress the lag intervals.
    g = df.loc[df.ground == key].set_index("time").asfreq("h")
    base = pd.DataFrame(index=g.index)
    for lag in [1, 2, 3, 6, 12, 24]:
        base[f"pm25_lag_{lag}"] = g.pm25.shift(lag - 1)
    rolling = g.pm25.rolling(6, min_periods=3)
    base["pm25_roll_mean_6"] = rolling.mean()
    base["pm25_roll_std_6"] = rolling.std(ddof=0)
    angle = np.deg2rad(g.direction)
    base["wind_u"] = -g.speed * np.sin(angle) / 3.6
    base["wind_v"] = -g.speed * np.cos(angle) / 3.6
    base["temp_c"], base["rh_pct"] = g.temp, g.rh
    base["station_lon"] = venue["station"]["lon"]
    base["ground"] = key
    base["origin"] = base.index
    base["fold"] = np.searchsorted(cutoffs, base.index.to_pydatetime(), side="right")
    for h in range(1, 25):
        targets = base.index + pd.Timedelta(h, unit="h")
        f = base.copy()
        f["horizon_h"] = h
        f["hour_sin"] = np.sin(2 * np.pi * targets.hour / 24)
        f["hour_cos"] = np.cos(2 * np.pi * targets.hour / 24)
        f["dow"] = targets.weekday
        f["month"] = targets.month
        f["y"] = g.pm25.shift(-h)
        same_fold = f.fold == base.fold.shift(-h)
        yield f[same_fold].dropna(subset=["y", "pm25_lag_1"])


pairs = pd.concat([frame for g in GROUNDS for frame in examples(g)], ignore_index=True)
train, cal, test = [pairs[pairs.fold == i].reset_index(drop=True) for i in range(3)]


def export_features(frame):
    # Preserve binary64 values. Decimal rounding changes branches at very small split thresholds.
    return [[v if np.isfinite(v) else None for v in row] for row in frame[features].to_numpy().tolist()]


def compact(node):
    if "leaf_value" in node:
        return node["leaf_value"]
    if node["decision_type"] != "<=" or node["missing_type"] == "Zero":
        raise ValueError("Unsupported split")
    return [node["split_feature"], node["threshold"], int(node["default_left"]) if node["missing_type"] == "NaN" else 2,
            compact(node["left_child"]), compact(node["right_child"])]


def score(frame):
    return np.stack([m.predict(frame[features], num_threads=4) for m in models], axis=1)


models = []
matrix = lgb.Dataset(train[features], label=train.y, free_raw_data=False)
for alpha in [0.1, 0.5, 0.9]:
    params = dict(objective="quantile", alpha=alpha, learning_rate=0.09, num_leaves=15,
                  min_data_in_leaf=90, verbosity=-1, seed=19, deterministic=True,
                  force_col_wise=True, num_threads=4)
    models.append(lgb.train(params, matrix, num_boost_round=75))
lo, _, hi = np.sort(score(cal), axis=1).T
errors = np.maximum(lo - cal.y.to_numpy(), cal.y.to_numpy() - hi)
order = np.argsort(errors)
radii = {}
for key, distance in DISTANCE.items():
    weights = np.exp(-((cal.ground.map(DISTANCE).to_numpy() - distance) ** 2) / 50)
    mass = np.cumsum(weights[order])
    level = min(1, np.ceil(0.8 * (len(cal) + 1)) / len(cal))
    radii[key] = max(0.0, float(errors[order[np.searchsorted(mass, level * mass[-1])]]))

raw = score(test)
lo, med, hi = np.sort(raw.clip(0, 1000), axis=1).T
y, baseline = test.y.to_numpy(), test.pm25_lag_1.to_numpy()
radius = test.ground.map(radii).to_numpy()
peak = y >= np.quantile(y, 0.9)


def metrics(prediction):
    error = np.abs(prediction - y)
    return dict(mae=float(error.mean()), rmse=float(np.sqrt((error**2).mean())),
                topDecileMae=float(error[peak].mean()))


report = dict(cutoffs=[str(t) for t in cutoffs], pairs=[len(train), len(cal), len(test)],
              lightgbm=metrics(med), persistence=metrics(baseline),
              rawCoverage=float(((lo <= y) & (hi >= y)).mean()),
              adjustedCoverage=float(((lo-radius <= y) & (hi+radius >= y)).mean()),
              trainingHours=len(df), radii=radii, version=lgb.__version__)
print(json.dumps(report, indent=2))
Path("docs/model-metrics.json").write_text(json.dumps(report, indent=2) + "\n")
# Export only origin features for complete held-out days. The web runtime evaluates the trees.
origins = {}
for date in history:
    midnight = test[test.origin == pd.Timestamp(date)]
    if len(midnight) != len(GROUNDS)*24:
        continue
    origins[date] = {key: export_features(group.sort_values("horizon_h"))
                     for key, group in midnight.groupby("ground")}
if not origins:
    raise ValueError("No held-out day suitable for replay")
trees = [[compact(t["tree_structure"]) for t in model.dump_model()["tree_info"]] for model in models]
bundle = dict(features=features, trees=trees, radii=radii, origins=origins, version="winter-v1")
(DATA / "model.json").write_text(json.dumps(bundle, separators=(",", ":"), allow_nan=False) + "\n")
indices = np.linspace(0, len(test)-1, 220, dtype=int)
parity = dict(x=export_features(test.iloc[indices]),
              predictions=raw[indices].tolist())
(DATA / "parity.json").write_text(json.dumps(parity, separators=(",", ":")) + "\n")
print("Model replays:", list(origins))
