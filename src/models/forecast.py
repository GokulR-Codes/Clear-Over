"""Pure NumPy/SciPy inference over a city catalogue entry."""
from itertools import combinations
import json
import numpy as np
from scipy.special import ndtr
from scipy.spatial.distance import cdist

from src.features import CORE, positions
from src.models import Model, contrast, prob, decision
from src.models.calibration import Intervals, bounds, NORMAL
from src.settings import CONFIG, ROOT, iso


class Engine:
    def __init__(self, artifact=None):
        d = artifact or json.loads((ROOT/"artifacts/india.json").read_bytes())
        self.model = Model(d["model"],**d["params"])
        self.uncertainty = Intervals(d["intervals"])
        self.wrapper = d["wrapper"]
        self.scaling = d["scaling"]
        self.threshold = CONFIG["threshold"]

    def estimate(self, obs, targets, support):
        mu, sd, cov = self.model.predict(obs,targets)
        points, pairs = [], {}
        for i,near in enumerate(support):
            q,ess = self.uncertainty.local(near)
            width = q[self.wrapper]
            lo,hi = bounds(mu[i],sd[i],width)
            # Gaussian approximation re-scaled to the selected central 80% band.
            scale = max(1e-6,sd[i]*width[1]/NORMAL[1])
            below = ndtr((np.log1p(self.threshold)-mu[i])/scale)
            warning = "LOW_SUPPORT" if ess<CONFIG["ess_min"] else (
                "OUTSIDE_LAG_RANGE" if near[1]>max(CONFIG["lags"]) else None)
            points.append(dict(p50=round(max(0.,np.expm1(mu[i])),2),
                intervals={str(n):[round(float(l),2),round(float(h),2)]
                           for n,l,h in zip((50,80,90),lo,hi)},
                p_below=round(float(below),5),ess=round(ess,1),calibration_warning=warning))
        for i,j in combinations(range(len(targets)),2):
            z = contrast(mu[[i,j]],cov[np.ix_([i,j],[i,j])])
            p = float(prob(z,self.scaling))
            pairs[f"{i}/{j}"] = dict(p_a_cleaner=p,decision=decision(p))
        return points,pairs

    def city(self, city, monitors, now, hours=97):
        venues = city["venues"]
        if not monitors:
            return None, []
        obs = np.array([[m[k] for k in CORE] for m in monitors],float)
        targets = np.array([[0,v["lat"],v["lon"],0,0,0] for v in venues],float)
        origin = targets[:,1].mean()
        distances = cdist(positions(targets,origin),positions(obs,origin))
        ids = np.flatnonzero((distances.min(0)<=CONFIG["radius_km"]) & (obs[:,0]<=now) &
                             (now-obs[:,0]<=CONFIG["max_age_hr"]))
        if not len(ids):
            return None, []
        nearest = ids[distances[:,ids].argmin(1)]
        km = distances[np.arange(len(targets)),nearest]
        usable = np.flatnonzero(km<=CONFIG["radius_km"])
        metadata = []
        for i in usable:
            m = monitors[nearest[i]]
            metadata.append(dict(id=venues[i]["id"],km=round(float(km[i]),3),
                station=m["name"],station_last_reported_utc=m["station_last_reported_utc"],
                age_min=m["age_min"],provider=m["provider"],licenses=m["licenses"]))
        if len(usable)<2:
            return None,[monitors[i] for i in ids]
        series = []
        for j in range(hours):
            t = np.ceil(now-.5)+.5+j  # whole hours in IST
            targets[:,0] = t
            support = np.column_stack((km,t-obs[nearest,0]))[usable]
            points,pairs = self.estimate(obs[ids],targets[usable],support)
            series.append(dict(at=iso(t),points=points,pairs=pairs))
        return dict(city=city["id"],model=self.model.name,wrapper=f"U{self.wrapper}",at=iso(now),
                    threshold=self.threshold,venues=metadata,series=series),[monitors[i] for i in ids]
