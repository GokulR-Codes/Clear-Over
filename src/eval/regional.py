"""Separate future ablation, never overwrite the published final test or deploy a different feature set."""
import pandas as pd
import numpy as np
from src.eval.fit import load, crps
from src.eval.splits import BOUNDARIES, cases
from src.ingest.regional import aligned
from src.models import Model
from src.settings import CACHE


def compare():
    frame = aligned(load())
    start, train_end, cal_end, stop = BOUNDARIES
    train = frame[(frame.t>=start)&(frame.t<train_end)&~frame.held]
    validation = list(cases(train,train_end-7*24,train_end,stride=9,held=False,sectors=False))
    if not validation or not (frame.t.between(train_end,cal_end,inclusive="left")).any():
        raise ValueError("NOT RUN. Need aligned training and calibration periods.")
    models = [Model(name,validation=validation).fit(train) for name in ("B0","B1","B2-CAMS","B2-GEOS")]
    rows = []
    for case in cases(frame,cal_end,stop):
        if len(case.targets)!=1:
            continue
        y = case.targets[0,3]
        for model in models:
            mu,sd,_ = model.predict(case.obs,case.targets,monitor=True)
            rows.append(dict(model=model.name,city=case.city,t=case.targets[0,0],lag=case.lag,
                             bucket=case.bucket,sector=case.sector,y=y,median=np.expm1(mu[0]),
                             crps=crps(mu[0],sd[0],np.log1p(y))))
    if not rows:
        raise ValueError("NOT RUN. Need aligned final cases.")
    pd.DataFrame(rows).to_csv(CACHE/"regional_comparison.csv",index=False)


if __name__=="__main__":
    compare()
