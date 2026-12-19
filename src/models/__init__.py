import logging
import numpy as np
from scipy.linalg import solve_triangular
from scipy.spatial.distance import cdist
from scipy.special import ndtr, stdtr
from src.features import T, LAT, PM, CAMS, GEOS, positions
from src.models import trend


def kernel(h, u, p):
    if "ell_s" in p:
        return p["sigma"]**2 * np.exp(-h/p["ell_s"]-u/p["ell_t"])
    psi = 1+p["a"]*u**(2*p["alpha"])
    return p["sigma"]**2/psi**(1+p["delta"]) * np.exp(
        -p["c"]*h**(2*p["gamma"])/psi**(p["beta"]*p["gamma"]))


def factor(k, tau):
    for jitter in (1e-10, 1e-8, 1e-6, 1e-4):
        try:
            return np.linalg.cholesky(k + (tau*tau+jitter)*np.eye(len(k)))
        except np.linalg.LinAlgError:
            logging.warning("Cholesky failed at jitter %g", jitter)
    raise np.linalg.LinAlgError("Covariance remains indefinite")


def prob(z, scaling):
    z = np.asarray(z)/scaling["temperature"]
    return stdtr(4, z) if scaling["cdf"] == "t4" else ndtr(z)


def decision(p):
    return "PLAY_GROUND_A" if p >= .8 else "PLAY_GROUND_B" if p <= .2 else "INDETERMINATE"


def contrast(mu, cov):
    return (mu[1]-mu[0])/np.sqrt(max(cov[0,0]+cov[1,1]-2*cov[0,1],1e-9))


class Model:
    def __init__(self, name, **params):
        self.name, self.p = name, params

    def fit(self, train_df):
        from src.eval.fit import fit_model
        self.p.update(fit_model(self.name, train_df, self.p))
        return self

    def predict(self, obs_df, target_df, monitor=False):
        obs, targets = np.asarray(obs_df, float), np.asarray(target_df, float)
        if not len(targets) or (len(obs) and obs[:,T].max() > targets[:,T].min()):
            raise ValueError("Empty targets or future observations")
        p, n = self.p, len(obs)
        rows = np.concatenate([obs, targets])
        target = targets[:,T].max()
        xy = positions(rows, targets[:,LAT].mean(), p.get("adv",0.), target)
        h = cdist(xy,xy)
        u = np.abs(rows[:,T,None]-rows[None,:,T])
        if self.name.startswith("B"):
            if self.name in ("B0", "B1"):
                if not n:
                    raise ValueError("No observation")
                dist = h[n:,:n]
                if self.name == "B0":
                    mu = np.log1p(obs[np.argmin(dist,axis=1),PM])
                else:
                    w = np.maximum(.25,dist)**(-p["power"])*np.exp(-u[n:,:n]/p["decay"])
                    mu = np.log1p((w@obs[:,PM])/w.sum(axis=1))
            else:
                mu = targets[:,CAMS if self.name == "B2-CAMS" else GEOS]
            cov = p["variance"] * np.exp(-h[n:,n:]/p["range"] - u[n:,n:]/p["decay_error"])
        else:
            base = trend.predict(rows,p["trend"])
            k = kernel(h,u,p)
            chol = factor(k[:n,:n],p["tau"])
            v = solve_triangular(chol,k[:n,n:],lower=True)
            r = np.log1p(obs[:,PM]) - base[:n]
            mu = base[n:] + v.T@solve_triangular(chol,r,lower=True)
            cov = k[n:,n:] - v.T@v
            if monitor:
                cov += np.eye(len(targets))*p["tau"]**2
        return mu, np.sqrt(np.diag(cov).clip(1e-12)), cov

    def compare(self, ground_a, ground_b, obs_df, scaling):
        mu, _, cov = self.predict(obs_df, np.array([ground_a,ground_b]))
        p = float(prob(contrast(mu,cov),scaling))
        return dict(p_a_cleaner=p, decision=decision(p))
