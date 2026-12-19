"""Fit, including model selection, ends before calibration starts."""
import time
import numpy as np
import pandas as pd
from scipy.optimize import minimize, minimize_scalar
from scipy.spatial.distance import cdist
from scipy.linalg import solve_triangular
from scipy.special import ndtr

from src.eval.splits import BOUNDARIES, partition, cases
from src.features import CORE, T, LAT, PM, positions
from src.models import kernel, factor, Model, trend
from src.settings import CACHE, CONFIG, RESULTS, write


def crps(mu, sd, y, log=False):
    z = (y-mu)/sd
    if log:
        return sd*(z*(2*ndtr(z)-1)+np.sqrt(2/np.pi)*np.exp(-.5*z*z)-1/np.sqrt(np.pi))
    # Lognormal CRPS, shifted by -1 on both truth and forecast.
    return np.exp(y)*(2*ndtr(z)-1)-2*np.exp(mu+sd*sd/2)*(ndtr(z-sd)+ndtr(sd/np.sqrt(2))-1)


def blocks(df, mean, adv):
    rng = np.random.default_rng(CONFIG["seed"])
    chunks = []
    for _, group in df.groupby("city"):
        if group.sid.nunique() < 2:
            continue
        rows = matrix(group.sort_values("t"))
        for t in rng.choice(rows[:,T],2):
            w = rows[(rows[:,T] <= t) & (rows[:,T] > t-12)]
            if len(w) < 6:
                continue
            if len(w) > 36:
                w = w[rng.choice(len(w),36,replace=False)]
            xy = positions(w,w[:,LAT].mean(),adv,t)
            chunks.append((cdist(xy,xy), np.abs(w[:,T,None]-w[None,:,T]),
                           np.log1p(w[:,PM])-trend.predict(w,mean)))
    if not chunks:
        raise ValueError("NOT RUN. Need multiple simultaneous training stations.")
    return chunks


def matrix(df):
    return df[CORE+[c for c in df if c.startswith("feature_")]].to_numpy(float)


def fit_model(name, df, cfg):
    if name.startswith("B"):
        # Strictly training-period rolling-origin, out-of-station errors.
        origin = cfg.pop("validation")
        singles = [s for s in origin if len(s.targets)==1]
        def residuals(power,decay):
            temp = Model(name,power=power,decay=decay,range=1.,variance=1.,decay_error=1.)
            return np.array([temp.predict(s.obs,s.targets)[0][0]-np.log1p(s.targets[0,PM]) for s in singles])
        params = [(p,d) for p in (1.,2.,3.) for d in (1.,4.,12.)] if name == "B1" else [(1.,1.)]
        mse, power, decay = min((np.mean(residuals(p,d)**2),p,d) for p,d in params)
        # Fit spatial correlation of simultaneous prediction errors, including B0/B1.
        temp = Model(name,power=power,decay=decay,range=1.,variance=1.,decay_error=1.)
        distances, products = [], []
        for s in origin:
            if len(s.targets)!=2:
                continue
            err = temp.predict(s.obs,s.targets)[0]-np.log1p(s.targets[:,PM])
            distances.append(np.linalg.norm(np.diff(positions(s.targets,s.targets[:,LAT].mean()),axis=0)))
            products.append(err.prod())
        if not distances:
            raise ValueError("NOT RUN. Simultaneous station pairs required")
        corr = minimize_scalar(lambda r: np.mean((mse*np.exp(-np.array(distances)/r)-products)**2),
                               bounds=(.1,200.),method="bounded")
        return dict(variance=float(mse),power=power,decay=decay,range=float(corr.x),decay_error=decay)
    sample = blocks(df,cfg["trend"],cfg.get("adv",0.))
    limits = dict(sigma=(.01,3.), tau=(.005,2.))
    if name=="M1":
        limits.update(ell_s=(.1,400.),ell_t=(.1,96.))
    else:
        limits.update(a=(.001,5.),c=(.001,4.),alpha=(.1,1.),gamma=(.1,1.),delta=(0.,3.))
        if name != "M2-separable":
            limits.update(beta=(.0001,1.))
    def unpack(x):
        p = dict(zip(limits,x))
        if name=="M2-separable":
            p["beta"]=0.
        return p
    def loss(x):
        p = unpack(x)
        value = 0.
        for h,u,y in sample:
            l = factor(kernel(h,u,p),p["tau"])
            r = solve_triangular(l,y,lower=True,check_finite=False)
            value += np.log(np.diag(l)).sum()+.5*r@r
        return value
    starts = [dict(sigma=s,tau=.15,ell_s=r,ell_t=d,a=1/d,c=1/r,alpha=.6,gamma=.5,delta=.1,beta=.4)
              for s,r,d in ((.5,8.,3.),(1.,40.,12.))]
    results = [minimize(loss,[start[k] for k in limits],method="L-BFGS-B",bounds=list(limits.values()),
                        options={"maxiter":100}) for start in starts]
    best = min(results,key=lambda r:r.fun)
    if not np.isfinite(best.fun):
        raise ValueError("GP fitting failed")
    return dict(unpack(best.x),nll=best.fun,converged=bool(best.success))


def load():
    if not (CACHE/"hours.csv.gz").exists():
        raise SystemExit("NOT RUN. Set OPENAQ_API_KEY and run python -m src.ingest.archive first.")
    return partition(pd.read_csv(CACHE/"hours.csv.gz"))


def fit(frame):
    started = time.perf_counter()
    _, end, _, _ = BOUNDARIES
    train = frame[(frame.t < end) & ~frame.held]
    cutoff = end-7*24
    inner = train[train.t < cutoff]
    # One fixed deterministic sample per origin, reused by all trend candidates.
    def sample(df, size):
        return matrix(df.sample(min(size,len(df)),random_state=CONFIG["seed"]))
    validation = sample(train[train.t >= cutoff],12000)
    records = []
    for days in (90,0):
        x = sample(inner[inner.t >= cutoff-days*24] if days else inner,50000)
        for name in ("ridge","spline","lightgbm"):
            mean = trend.fit(x,name)
            err = trend.predict(validation,mean)-np.log1p(validation[:,PM])
            records.append(dict(trend=name,days=days,log_rmse=np.sqrt(np.mean(err**2))))
    pd.DataFrame(records).to_csv(RESULTS/"trend.csv",index=False)
    best = min(r["log_rmse"] for r in records)
    # Within 1% use the simplest mean, preferring a shorter history.
    choice = min((r for r in records if r["log_rmse"] <= best*1.01),
                 key=lambda r: (["ridge","spline","lightgbm"].index(r["trend"]),-r["days"]))
    def fit_trend(df, stop):
        d = choice["days"]
        return trend.fit(sample(df[df.t >= stop-24*d] if d else df,50000),choice["trend"])
    inner_mean = fit_trend(inner,cutoff)
    cv = list(cases(train[train.t>=cutoff-12],cutoff,end,stride=9,held=False,sectors=False))
    print("Training CV",len(cv),choice,flush=True)
    candidates = {}
    names = ["B0","B1"]
    if any(c.startswith("feature_") for c in frame):
        names.extend(["B2-CAMS","B2-GEOS"])
    for name in names:
        candidates[name]=Model(name,validation=cv).fit(inner)
    for name in ["M1","M2-separable","M2","M2-adv"]:
        candidates[name] = Model(name,trend=inner_mean,adv=.25 if name=="M2-adv" else 0.).fit(inner)
        print(name,"converged",candidates[name].p["converged"],flush=True)
    scores = []
    for name,model in candidates.items():
        losses = []
        for s in cv:
            if len(s.targets)>1:
                continue
            mu,sd,_ = model.predict(s.obs,s.targets,True)
            y = np.log1p(s.targets[0,PM])
            losses.append([s.targets[0,T]//24,crps(mu[0],sd[0],y),
                           (np.expm1(mu[0])-np.expm1(y))**2, s.support[0,0]>=5 and s.support[0,1]>=3])
        a = np.array(losses)
        hard = a[a[:,3]>0]
        scores.append(dict(model=name,crps=a[:,1].mean(),rmse=np.sqrt(a[:,2].mean()),
                           hard_crps=hard[:,1].mean(),hard_rmse=np.sqrt(hard[:,2].mean())))
    # Challenger must improve overall and stale/distant CRPS by >1%, without worsening hard RMSE.
    selected = scores[0]
    for row in scores[1:]:
        if (row["crps"] < selected["crps"]*.99 and row["hard_crps"] < selected["hard_crps"]*.99
                and row["hard_rmse"] <= selected["hard_rmse"]):
            selected = row
    pd.DataFrame(scores).to_csv(RESULTS/"selection.csv",index=False)
    # Refit the trend and GP parameters on the full training period for all challengers.
    mean = fit_trend(train,end)
    for name, m in candidates.items():
        if not name.startswith("B"):
            m.p["trend"]=mean
            m.fit(train)
    export = dict(models={k:v.p for k,v in candidates.items()},selected=selected["model"],
                  fit_seconds=time.perf_counter()-started)
    write(CACHE/"fit.json",export)
    print("Frozen prior to calibration",selected)


if __name__ == "__main__":
    fit(load())
