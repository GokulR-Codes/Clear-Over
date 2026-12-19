"""[SYNTHETIC TEST ONLY — NOT EVIDENCE]"""
from importlib import import_module
import json
import numpy as np
from src.ingest.live import observe
from src.models.forecast import Engine
from src.settings import catalogue, hour

handler = import_module("src.lambda.handler")


class Feed:
    def locations(self):
        return [dict(id=5,isMonitor=True,name="Monitor",provider={"name":"source"},licenses=[],
                     coordinates={"latitude":20,"longitude":72},
                     sensors=[dict(id=i,parameter=dict(id=2,units="ug/m3")) for i in (21,22)])]

    def latest(self, pid, since):
        if pid!=2:
            return []
        return [dict(locationsId=5,sensorsId=sensor,value=22,
                     datetime={"utc":f"2026-12-01T0{i}:00:00Z"}) for i,sensor in enumerate((21,22))]


def test_replacement_lineage():
    rows, state, qc = observe(Feed(),hour("2026-12-01T03:00:00Z"),{})
    assert len(rows)==1 and rows[0]["sensor"]==22 and rows[0]["age_min"]==120
    assert rows[0]["lineage"]==["21","22"] and qc["deduplicated"]==1


def test_schema_ttl_and_low_support():
    city = catalogue()[0]
    t=hour("2026-12-01T03:00:00Z")
    site = city["venues"][0]
    monitor = dict(site,pm=50,u=0,v=0,t=t,station_last_reported_utc="2026-12-01T03:00:00Z",
                   age_min=0,licenses=[],provider={},sensor=1)
    engine = Engine()
    engine.uncertainty.z = np.ones((10,2))
    engine.uncertainty.scores = np.linspace(0,2,10)
    snap, obs = engine.city(city,[monitor],t,24)
    rows=list(handler.records(city,snap,obs,t))
    assert all(r["ttl"]>t*3600 and json.loads(r["payload"]) for r in rows)
    assert any(r["PK"].startswith("COMP#") for r in rows)
    assert any(r["PK"].startswith("GROUND#") and r["SK"].startswith("FCST#") for r in rows)
    assert len(snap["series"])==24
    assert snap["series"][0]["points"][0]["calibration_warning"]=="LOW_SUPPORT"
    assert engine.city(city,[],t)==(None,[])


def test_size_limit_includes_layers(tmp_path):
    import pytest
    package=import_module("src.lambda.package")
    layer=tmp_path/"layer"
    layer.mkdir()
    fn=tmp_path/"fn"
    fn.mkdir()
    (fn/"test").write_bytes(b"abc")
    (layer/"test").write_bytes(b"xyz")
    assert package.check([fn,layer])==6
    with pytest.MonkeyPatch.context() as change:
        change.setattr(package,"LIMIT",6)
        with pytest.raises(SystemExit):
            package.check([fn,layer])
