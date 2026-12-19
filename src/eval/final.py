"""Freeze raw final predictions once. Reporting and plotting only reuse those predictions."""
import json
import numpy as np
from src.eval.fit import load
from src.eval.splits import BOUNDARIES, cases
from src.eval.calibrate import infer
from src.models import Model
from src.settings import CACHE, RESULTS, write


def final(resume=False):
    lock = CACHE/"final.json"
    if lock.exists():
        raise SystemExit("Already evaluated this split. Use python -m src.eval.report to regenerate tables.")
    frame = load()
    fit = json.loads((CACHE/"fit.json").read_bytes())
    params = json.loads((CACHE/"calibration.json").read_bytes())
    pool = {name:Model(name,**p) for name,p in fit["models"].items()}
    assert pool.keys()==params.keys()
    start,end = BOUNDARIES[2:]
    test = frame[(frame.t>=start-12)&(frame.t<end)]
    examples = list(cases(test,start,end))
    print("Frozen evaluation cases",len(examples),flush=True)
    if not resume:
        singles,pairs = infer(pool,examples)
        for name,df in (("points",singles),("pairs",pairs)):
            df.to_csv(RESULTS/(name+".csv.gz"),index=False,float_format="%.10g")
        print(len(singles),len(pairs))
    elif not all((RESULTS/(name+".csv.gz")).exists() for name in ("points","pairs")):
        raise ValueError("Missing frozen outputs")
    demos = [s for s in examples if len(s.targets)==2 and s.support[0,0]<s.support[1,0]
             and s.support[0,1]<s.support[1,1] and s.targets[0,3]!=s.targets[1,3]]
    if demos:
        demo = max(demos,key=lambda s:s.targets[:,3].mean())
        write(CACHE/"demo.json",dict(city=demo.city,obs=np.nan_to_num(demo.obs).tolist(),
                                     targets=np.nan_to_num(demo.targets).tolist(),
                                     support=demo.support.tolist()))
    write(lock,dict(winner=fit["selected"],start=start,end=end,fit_seconds=fit["fit_seconds"]))


if __name__=="__main__":
    final()
