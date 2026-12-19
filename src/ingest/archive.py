"""Run from the repo root. Only the annual CPCB pollutant release is accepted."""
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re
from urllib.request import urlretrieve

import duckdb
import numpy as np
import pandas as pd

from src.settings import CACHE, CONFIG, ROOT, RESULTS, catalogue, hour, write
from src.ingest.providers import Client, LIMITS


def fetch(year):
    name = f"cpcb-air-quality-{year}.parquet"
    path = ROOT / ".cache" / name
    url = "https://github.com/Vonter/india-cpcb-aqi/releases/download/dataset/" + name
    if not path.exists():
        tmp = path.with_suffix(".part")
        urlretrieve(url, tmp)
        tmp.replace(path)
    with path.open("rb") as f:
        return str(path), {"url": url, "sha256": hashlib.file_digest(f, "sha256").hexdigest()}


def inventory(client):
    cache = CACHE / "inventory.json"
    if not cache.exists():
        write(cache, client.locations())
    return json.loads(cache.read_bytes())


def match(stations, locations):
    sites = defaultdict(dict)
    key = lambda name: re.sub("[^a-z0-9]", "", name.lower())
    for loc in locations:
        if loc["provider"]["name"] != "CPCB" or not loc.get("coordinates"):
            continue
        xy = loc["coordinates"]
        pos = round(xy["latitude"], 4), round(xy["longitude"], 4)
        sites[key(loc["name"])][pos] = loc["id"]
    venues = [(c["id"], p["lat"], p["lon"]) for c in catalogue() for p in c["venues"]]
    matches = []
    for sid, name in stations:
        candidates = sites.get(key(name), {})
        if len(candidates) != 1:
            continue
        (lat, lon), loc = next(iter(candidates.items()))
        d, city = min((111.195*np.hypot(lat-y, (lon-x)*np.cos(np.deg2rad(lat))), c) for c,y,x in venues)
        if d <= CONFIG["radius_km"]:
            matches.append(dict(sid=sid, lat=lat, lon=lon, city=city, loc=loc))
    return pd.DataFrame(matches).drop_duplicates("sid", keep=False).drop_duplicates(["lat","lon"], keep=False)


def prepare():
    CACHE.mkdir(parents=True, exist_ok=True)
    client = Client()
    locations = inventory(client)
    years = range(int(CONFIG["windows"][0][:4]), int(CONFIG["windows"][-1][:4])+1)
    paths, sources = zip(*(fetch(y) for y in years))
    start, _, _, stop = map(hour, CONFIG["windows"])
    db = duckdb.connect(config={"threads": "3", "memory_limit": "900MB"})
    db.read_parquet(list(paths)).create_view("raw")
    stations = db.sql('SELECT DISTINCT "Station ID", "Station Name" FROM raw ORDER BY 1,2').fetchall()
    match_df = match(stations, locations)
    if match_df.empty:
        raise ValueError("No unambiguous CPCB–OpenAQ coordinate matches")
    db.register("stations", match_df)
    db.execute(f"""
        CREATE TEMP TABLE observations AS
        WITH physical AS (
          SELECT "Station ID" sid, floor(epoch("Timestamp")/3600)::BIGINT+1 AS t,
                 "PM2.5 (µg/m³)" pm, "PM10 (µg/m³)" coarse, "WS (m/s)" speed, "WD (deg)" angle
          FROM raw WHERE epoch("Timestamp")/3600 >= {start} AND epoch("Timestamp")/3600 < {stop-1}
        )
        SELECT *, CASE WHEN pm IS NULL OR NOT isfinite(pm) THEN 'missing'
                       WHEN pm < 0 THEN 'negative' WHEN pm > {CONFIG["ceiling"]} THEN 'spike'
                       WHEN coarse < pm THEN 'inversion' ELSE 'valid' END qc
        FROM physical SEMI JOIN stations USING(sid)
    """)
    counts = dict(db.sql("SELECT qc,count(*) FROM observations GROUP BY qc").fetchall())
    data = db.sql("""
        SELECT sid,t,avg(pm) AS pm, avg(-speed*sin(radians(angle))) AS u,
               avg(-speed*cos(radians(angle))) AS v
        FROM observations WHERE qc='valid' GROUP BY sid,t ORDER BY sid,t
    """).df()
    # At least one valid quarter, using only completed UTC hours. Detect plateaus causally.
    change = data.sid.ne(data.sid.shift()) | data.t.diff().ne(1) | data.pm.ne(data.pm.shift())
    stuck = data.groupby(change.cumsum()).cumcount() >= 5
    frame = data[~stuck].merge(match_df, on="sid")
    total = sum(counts.values())
    last = frame.groupby("sid").t.max()
    audit = dict(sources=sources, coordinate_source="OpenAQ v3 /locations?iso=IN&parameters_id=2",
                 catalogue_cities=len(catalogue()), raw_station_names=len(stations), matched=len(match_df),
                 stations=len(last), cities=frame.city.nunique(), qc_quarters=counts,
                 stuck_hours=int(stuck.sum()), valid_hours=len(frame),
                 missing_pm_pct=100*counts.get("missing",0)/total,
                 hourly_gap_pct=100*(1-len(frame)/(len(last)*(stop-start-1))),
                 end_lag_hours=(stop-1-last).quantile([0,.5,.9,1]).to_dict(),
                 quota=LIMITS, calls=client.calls, windows=CONFIG["windows"])
    frame.to_csv(CACHE / "hours.csv.gz", index=False)
    write(RESULTS / "data_audit.json", audit)
    print(json.dumps(audit))


if __name__ == "__main__":
    prepare()
