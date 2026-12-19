"""Only the middle chronological split tunes uncertainty and temperature."""
import json
import numpy as np
import pandas as pd

from src.eval.fit import load
from src.eval.splits import cases, BOUNDARIES
from src.features import T, PM
from src.models import Model, contrast, prob
from src.models.calibration import calibrator, Intervals, scale_pairs, reliability, bounds
from src.settings import ROOT, CACHE, RESULTS, write


def infer(pool, examples):
    singles, pairs = [], []
    for s in examples:
        truth = s.targets[:,PM]
        meta = dict(t=int(s.targets[0,T]),city=s.city,sector=s.sector,lag=s.lag,bucket=s.bucket,
                    km=s.support[-1,0],age=s.support[-1,1],lat=s.targets[-1,1],lon=s.targets[-1,2])
        for name,model in pool.items():
            mu,sd,cov = model.predict(s.obs,s.targets,monitor=len(truth)==1)
            if len(truth)==1:
                singles.append(dict(meta,model=name,y=truth[0],mu=mu[0],sd=sd[0],
                                    score=abs(np.log1p(truth[0])-mu[0])/max(sd[0],1e-6)))
            elif truth[0]!=truth[1]:
                pairs.append(dict(meta,model=name,z=contrast(mu,cov),outcome=float(truth[0]<truth[1]),
                                  a_km=s.support[0,0],a_age=s.support[0,1],a=truth[0],b=truth[1]))
    return pd.DataFrame(singles),pd.DataFrame(pairs)


def pair_metrics(p,y):
    count,avg,rate = reliability(p,y)
    keep = (p<=.2)|(p>=.8)
    return dict(brier=np.mean((p-y)**2), ece=np.average(abs(rate-avg),weights=count),
                abstention=1-keep.mean(),decisions=int(keep.sum()),
                accuracy=np.mean((p[keep]>=.8)==y[keep]) if keep.any() else None)


def parameters(rows,k,h):
    return calibrator(rows.score.values,rows[["km","age"]].values,k,h)


def calibrate(frame, fitted):
    _,start,end,_ = BOUNDARIES
    pool = {name:Model(name,**params) for name,params in fitted["models"].items()}
    # Restrict lag history before constructing any forward validation cases.
    singles, pairs = infer(pool,cases(frame[(frame.t>=start-12)&(frame.t<end)],start,end,sectors=False))
    mid = (start+end)/2
    stats, calibrated = [], {}
    for name in pool:
        g = singles[singles.model==name]
        train, check = g[g.t<mid],g[g.t>=mid]
        if len(check)==0:
            raise ValueError("NOT RUN. Missing calibration targets.")
        candidates = []
        for k,h in ((20,.75),(40,1.),(80,1.5)):
            estimator = Intervals(parameters(train,k,h))
            q = np.array([estimator.local(x)[0][:,1] for x in check[["km","age"]].values])
            for w in range(3):
                if w<2 and k!=20:
                    continue
                lo,hi = bounds(check.mu.values,check.sd.values,q[:,w])
                y = check.y.values
                score = np.mean(hi-lo+10*np.maximum(lo-y,0)+10*np.maximum(y-hi,0))
                coverage = np.mean((lo<=y)&(y<=hi))
                stats.append(dict(model=name,wrapper=f"U{w}",k=k,h=h,picp=coverage,winkler=score))
                candidates.append((score,w,k,h))
        _,_,k,h = min(row for row in candidates if row[1]==2)
        wrapper = min(row[1] for row in candidates if row[0]<=1.01*min(candidates)[0])
        both = pairs[pairs.model==name]
        left,right = both[both.t<mid],both[both.t>=mid]
        if min(len(left),len(right))==0:
            raise ValueError("NOT RUN. Need simultaneous calibration pairs.")
        options = []
        for family in ("normal","t4"):
            scale = scale_pairs(left.z.values,left.outcome.values,family)
            values = pair_metrics(prob(right.z.values,scale),right.outcome.values)
            stats.append(dict(model=name,wrapper=family,**values))
            options.append(values)
        use_t = options[1]["brier"] < .99*options[0]["brier"] and options[1]["ece"] < options[0]["ece"]
        scale = scale_pairs(both.z.values,both.outcome.values,"t4" if use_t else "normal")
        calibrated[name] = dict(intervals=parameters(g,k,h),wrapper=wrapper,scaling=scale)
    pd.DataFrame(stats).to_csv(RESULTS/"calibration.csv",index=False)
    write(CACHE/"calibration.json",calibrated)
    winner = fitted["selected"]
    write(ROOT/"artifacts/india.json",dict(model=winner,params=fitted["models"][winner],
                                          calibrated_until=end,**calibrated[winner]))
    print("Calibrated",winner, len(singles)//len(pool),len(pairs)//len(pool),calibrated[winner]["scaling"])


if __name__=="__main__":
    calibrate(load(),json.loads((CACHE/"fit.json").read_bytes()))
