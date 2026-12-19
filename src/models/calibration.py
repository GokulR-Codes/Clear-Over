"""Conformal intervals and simultaneous-pair calibration."""
import numpy as np
from scipy.special import ndtri
from scipy.optimize import minimize_scalar
from src.models import prob

LEVELS = np.array([.5,.8,.9])
NORMAL = ndtri((1+LEVELS)/2)


def calibrator(scores, support, k=40, h0=1.):
    support = np.asarray(support)
    scale = np.maximum(support.std(0),1e-6)
    order = np.argsort(scores)
    return {"scores": np.asarray(scores)[order].tolist(), "z": (support[order]/scale).tolist(),
            "scale": scale.tolist(), "k": k, "h0": h0}


class Intervals:
    def __init__(self, settings):
        self.c = settings
        self.scores = np.array(settings["scores"])
        self.z = np.array(settings["z"])
        n = len(self.scores)
        indexes = np.ceil((n+1)*LEVELS).astype(int)-1
        if indexes.max() >= n:
            raise ValueError("Insufficient split conformal sample")
        self.global_q = self.scores[indexes]

    def local(self, support):
        dist = np.linalg.norm(self.z-np.array(support)/self.c["scale"],axis=1)
        k = min(self.c["k"],len(dist))
        h = max(self.c["h0"]*np.median(np.partition(dist,k-1)[:k]),1e-6)
        logw = -.5*(dist/h)**2
        w = np.exp(logw-logw.max())
        ess = w.sum()**2/(w@w)
        local = self.scores[np.searchsorted(np.cumsum(w),LEVELS*w.sum())]
        return np.array([NORMAL, self.global_q, local]), float(ess)


def bounds(mu, sigma, q):
    return np.maximum(0,np.expm1(mu-q*sigma)), np.maximum(0,np.expm1(mu+q*sigma))


def scale_pairs(z, outcomes, family):
    def loss(temp):
        return np.mean((prob(z,dict(cdf=family,temperature=temp))-outcomes)**2)
    res = minimize_scalar(loss, bounds=(.05,100.),method="bounded")
    return dict(cdf=family,temperature=float(res.x))


def reliability(p, y):
    bin_id = np.minimum(9,(10*np.asarray(p)).astype(int))
    counts = np.bincount(bin_id,minlength=10)
    av = lambda a: np.bincount(bin_id,weights=a,minlength=10)/counts.clip(1)
    return counts,av(p),av(y)
