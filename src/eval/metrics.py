import json
import numpy as np
import pandas as pd

from src.eval.fit import crps
from src.eval.splits import BINS, SECTORS
from src.eval.calibrate import pair_metrics
from src.models import prob
from src.models.calibration import Intervals, bounds, reliability
from src.settings import CONFIG, RESULTS, CACHE


def slices(g):
    main = g[g.sector.isna()]
    yield "all",main
    yield "stale/distant",main[(main.age>=3)&(main.km>=5)]
    for bucket in BINS:
        for lag in CONFIG["lags"]:
            yield f"{bucket}/{lag}",main[(main.bucket==bucket)&(main.lag==lag)]
    for sector in SECTORS:
        yield sector,g[g.sector==sector]


def point_table(g, settings):
    cal = Intervals(settings["intervals"])
    rows = [cal.local(x) for x in g[["km","age"]].values]
    q = np.stack([x[0] for x in rows])
    g = g.copy()
    g["ess"] = [x[1] for x in rows]
    g["err"] = np.expm1(g.mu).clip(lower=0)-g.y
    g["sq"] = g.err**2
    for log,field in [(True,"crps_log"),(False,"crps")]:
        g[field] = crps(g.mu,g.sd,np.log1p(g.y),log)
    for w in range(3):
        for j,level in enumerate([50,80,90]):
            lo,hi = bounds(g.mu,g.sd,q[:,w,j])
            suffix = f"{w}_{level}"
            g["coverage"+suffix] = (lo<=g.y)&(g.y<=hi)
            g["width"+suffix] = hi-lo
            g["score"+suffix] = hi-lo+200/(100-level)*(np.maximum(lo-g.y,0)+np.maximum(g.y-hi,0))
    return g


def summarize(g):
    for group,s in slices(g):
        for w in range(3):
            stats = dict(model=g.model.iloc[0],slice=group,n=len(s),wrapper=f"U{w}")
            if len(s):
                stats.update(rmse=np.sqrt(s.sq.mean()),mae=s.err.abs().mean(),bias=s.err.mean(),
                             medae=s.err.abs().median(),crps=s.crps.mean(),crps_log=s.crps_log.mean(),
                             ess=s.ess.mean(),low_support=(s.ess<CONFIG["ess_min"]).mean())
                for level in [50,80,90]:
                    for field,out in [("coverage","picp"),("width","piw"),("score","winkler")]:
                        stats[out+str(level)] = s[field+str(w)+"_"+str(level)].mean()
            yield stats


def bootstrap(table,winner):
    rng = np.random.default_rng(CONFIG["seed"])
    for group in ("all","stale/distant"):
        data = pd.concat([dict(slices(g))[group] for g in table])
        days = data.groupby(["model",data.t//24])[["sq","crps"]].sum()
        n = data[data.model==winner].groupby(data.t//24).size().values
        index = rng.integers(len(n),size=(2000,len(n)))
        def draw(model):
            return (days.loc[model].values[index].sum(axis=1)/n[index].sum(1)[:,None])**[.5,1]
        win = draw(winner)
        for model in data.model.unique():
            if model==winner:
                continue
            diff = win-draw(model)
            for j,metric in enumerate(["rmse","crps"]):
                low,high = np.quantile(diff[:,j],[.025,.975])
                yield dict(slice=group,winner=winner,against=model,metric=metric,lower=low,upper=high)


def tables():
    settings = json.loads((CACHE/"calibration.json").read_bytes())
    fit = json.loads((CACHE/"final.json").read_bytes())
    winner = fit["winner"]
    points = pd.read_csv(RESULTS/"points.csv.gz")
    pairs = pd.read_csv(RESULTS/"pairs.csv.gz")
    sets = [point_table(g,settings[name]) for name,g in points.groupby("model")]
    point_stats = pd.DataFrame([r for g in sets for r in summarize(g)])
    pair_stats, bins = [], []
    for name,g in pairs.groupby("model"):
        for label,s in slices(g):
            p = prob(s.z.values,settings[name]["scaling"])
            y = s.outcome.values
            pair_stats.append(dict(model=name,slice=label,n=len(s),**(pair_metrics(p,y) if len(s) else {})))
            if len(s):
                for j,(n,pred,real) in enumerate(zip(*reliability(p,y))):
                    bins.append(dict(model=name,slice=label,bin=j,count=n,predicted=pred,observed=real))
    for filename,df in [("metrics",point_stats),("pair_metrics",pd.DataFrame(pair_stats)),
                        ("reliability",pd.DataFrame(bins)),("bootstrap",pd.DataFrame(bootstrap(sets,winner)))]:
        df.to_csv(RESULTS/(filename+".csv"),index=False)
    return fit, settings[winner]
