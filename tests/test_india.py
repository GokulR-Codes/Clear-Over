"""[SYNTHETIC TEST ONLY — NOT EVIDENCE]"""
import numpy as np
import pytest
from src.features import attach
from src.ingest.providers import Client, WEATHER
from src.models import Model, kernel, contrast, decision, factor
from src.models.calibration import Intervals, calibrator, bounds, scale_pairs
from src.qc import concentration, reject, stuck
from src.eval.splits import mask
from src.settings import catalogue, hour


def test_national_catalogue():
    cities = catalogue()
    assert len({c["region"] for c in cities}) == 36
    ids = [v["id"] for c in cities for v in c["venues"]]
    assert len(ids)==len(set(ids)) and len(cities)>=53


def test_units_times_and_qc():
    assert hour("2026-01-01T05:30:00+05:30")==hour("2026-01-01T00:00:00Z")
    with pytest.raises(ValueError):
        hour("2026-01-01")
    assert concentration(.125,"mg/m³")==125
    assert concentration(90,"AQI") is None
    assert [reject(x) for x in (-1,np.nan,2000,900)]==["negative","missing","spike",None]
    assert reject(50,40)=="inversion"
    assert stuck(5,(4,20),5,20)==(6,True) and stuck(5,(3,20),5,20)==(1,False)


def test_budget_and_cooldown(tmp_path):
    c = Client(tmp_path,lambda:100)
    c.reserve("openaq",1)
    c.record_headers("openaq",{"x-ratelimit-remaining":"0","x-ratelimit-reset":"120"})
    with pytest.raises(RuntimeError):
        Client(tmp_path,lambda:170).reserve("openaq",1)
    with pytest.raises(RuntimeError):
        c.reserve("meteo",601)


def test_receipt_cutoff_and_dense_features():
    rows = [dict(id="x",lat=12,lon=80,t=20)]
    snaps = [dict(id="x",t=t,cams=25,geos=35,available=10,**dict.fromkeys(WEATHER,1)) for t in (14,17,20)]
    with pytest.raises(ValueError):
        attach(rows,snaps,9)
    out = attach(rows,snaps+[dict(snaps[-1],available=12,cams=999)],11)
    assert np.allclose(out[0,6:12],[np.log(26),np.log(36),0,0,0,0])
    assert out[0,13]==.1


def test_psd_and_separability():
    rng = np.random.default_rng(7)
    from scipy.spatial.distance import cdist
    x = rng.random((40,3))
    h = cdist(x[:,:2],x[:,:2])
    u = abs(x[:,2,None]-x[None,:,2])
    p = dict(sigma=1.2,a=.4,c=.7,alpha=.6,gamma=.7,delta=.4,beta=.8)
    k = kernel(h,u,p)
    assert np.allclose(k,k.T) and np.linalg.eigvalsh(k).min() > -1e-9
    p["beta"]=0
    assert np.allclose(kernel(h,u,p), kernel(h,0,p)*kernel(0,u,p)/p["sigma"]**2)
    assert np.isfinite(factor(np.ones((3,3)),1e-8)).all()


def test_nugget_pair_and_leakage():
    m = Model("M1",ell_s=4,ell_t=6,sigma=.7,tau=.2,
              trend=dict(type="ridge",center=[0]*7,scale=[1]*7,coef=[3]+[0]*7))
    x = np.array([[0,20,75,42,0,0]])
    targets = np.array([[1,20,75,0,0,0],[1,20.01,75,0,0,0]])
    mu,_,cov = m.predict(x,targets)
    assert np.allclose(m.predict(x,targets,True)[2]-cov,np.eye(2)*.04)
    assert cov[0,1]>0 and abs(contrast(mu,cov))>abs(contrast(mu,np.diag(np.diag(cov))))
    with pytest.raises(ValueError):
        m.predict(targets,x)
    assert [decision(p) for p in (.8,.2,.5)]==["PLAY_GROUND_A","PLAY_GROUND_B","INDETERMINATE"]


def test_mask():
    a = np.array([[0,20,75,4,0,0],[3,20,75,5,0,0],[3,20,75.01,20,0,0],[3,20,75.2,30,0,0]])
    obs,z = mask(a,a[[2]],3,3,0,np.zeros(4,bool))
    assert len(obs)==2 and 5 not in obs[:,3] and 20 not in obs[:,3] and z[0,1]==3


def test_conformal():
    q,ess = Intervals(calibrator(np.arange(10),np.ones((10,2)))).local([1,1])
    assert np.allclose(q[1],[5,8,9]) and ess==pytest.approx(10)
    assert bounds(0,1,q)[0].min()==0
    assert scale_pairs(np.array([1,-2]),np.array([1,0]),"normal")["temperature"]>0
