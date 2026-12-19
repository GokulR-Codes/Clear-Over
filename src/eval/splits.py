"""Forward splits and fully held-out targets. Identical cases for every competitor."""
from dataclasses import dataclass
import numpy as np
from scipy.spatial.distance import cdist
from src.features import T, LAT, PM, CORE, positions
from src.settings import CONFIG, hour

BOUNDARIES = list(map(hour, CONFIG["windows"]))
BINS = ["<3", "3–5", "5–10", "10+"]
SECTORS = ["east","north","west","south"]


def partition(frame):
    sites = frame.drop_duplicates("sid").sort_values(["city","sid"]).copy()
    sites["sector"] = ""
    sites["held"] = False
    for i, (_, group) in enumerate(sites.groupby("city")):
        xy = positions(group[CORE].values, group.lat.mean())
        dx, dy = (xy-xy.mean(0)).T
        quadrant = np.floor((np.arctan2(dy,dx)+np.pi/4)/(np.pi/2)).astype(int)%4
        sites.loc[group.index,"sector"] = np.array(SECTORS)[quadrant]
        if len(group) < 2:
            continue
        # Reserve a whole sector, and a second target if needed for simultaneous pairs.
        available = sorted(set(quadrant))
        reserved = quadrant == available[i % len(available)]
        if reserved.sum() == 1 and len(group) >= 3:
            reserved[np.flatnonzero(~reserved)[0]] = True
        sites.loc[group.index,"held"] = reserved
    sites["whole"] = sites.groupby(["city","sector"]).held.transform("all")
    return frame.merge(sites[["sid","sector","held","whole"]],on="sid")


@dataclass
class Case:
    city: str
    obs: np.ndarray
    targets: np.ndarray
    lag: int
    support: np.ndarray
    sector: str = ""

    @property
    def bucket(self):
        return BINS[np.searchsorted(CONFIG["distances"],self.support[-1,0],side="right")-1]


def mask(history, targets, t, lag, floor, excluded, sector=""):
    eligible = history[:,T] <= t
    latest,excluded = history[eligible],excluded[eligible]
    if not len(latest):
        return
    # Use the last report per physical site, optionally falling back to an older report.
    xy = positions(np.vstack((latest,targets)), targets[:,LAT].mean())
    distances = cdist(xy[-len(targets):],xy[:-len(targets)])
    allowed = (distances.min(0) > .001) & (distances[-1] >= floor) & ~excluded
    if not allowed.any():
        return
    nearest = np.where(allowed,distances[-1],np.inf).argmin()
    near = (latest[:,1:3] == latest[nearest,1:3]).all(axis=1)
    allowed &= ~near | (latest[:,T] <= t-lag)
    if not (near & allowed).any():
        return
    ids = np.flatnonzero(allowed)[::-1]
    _, unique = np.unique(latest[ids,1:3], axis=0,return_index=True)
    idx = ids[unique]
    dm = distances[:,idx]
    ii = dm.argmin(1)
    support = np.column_stack((dm.min(1),t-latest[idx[ii],T]))
    return latest[idx], support


def cases(frame, start, end, stride=6, held=True, sectors=True):
    for ci, (city, city_df) in enumerate(frame.groupby("city")):
        if city_df.sid.nunique() < 2:
            continue
        group = city_df.sort_values("t")
        cols = CORE + [c for c in frame if c.startswith("feature_")]
        rows = group[cols].to_numpy(float)
        is_target, block = group.held.values == held, group.sector.values
        for j, t in enumerate(range(int(start)+ci%stride, int(end), stride)):
            lo, first, hi = np.searchsorted(rows[:,T], [t-CONFIG["max_age_hr"],t,t+1])
            choices = np.flatnonzero(is_target[first:hi])+first
            if not len(choices):
                continue
            choices = np.roll(choices, j)
            idx = choices[0]
            hist = rows[lo:hi]
            lag = CONFIG["lags"][(j+ci)%len(CONFIG["lags"])]
            for mode in (["single","pair","block","block_pair"] if sectors else ["single","pair"]):
                sector = ""
                excluded = np.zeros(len(hist),bool)
                target = rows[[idx]]
                if mode.startswith("block"):
                    sector = block[idx]
                    excluded = block[lo:hi] == sector
                    # Only audit a sector if no member of it informed fitting.
                    if not group.whole.iat[idx]:
                        continue
                if mode.endswith("pair"):
                    eligible = choices[block[choices]==sector] if sector else choices
                    if len(eligible) < 2:
                        continue
                    target = rows[eligible[:2]]
                seen = set()
                for floor in CONFIG["distances"] if not sector else [0]:
                    res = mask(hist,target,t,lag,floor,excluded)
                    if res is None:
                        continue
                    obs, support = res
                    case = Case(city,obs,target,lag,support,sector)
                    if case.bucket not in seen:
                        seen.add(case.bucket)
                        yield case
