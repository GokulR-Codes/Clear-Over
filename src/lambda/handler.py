"""EventBridge or local CLI. Calls only the national feed, never per venue."""
import json
import os
from time import time, perf_counter
import numpy as np
from src.ingest.live import observe
from src.ingest.providers import Client
from src.models.forecast import Engine
from src.settings import CACHE, CONFIG, catalogue, write, iso

cold = True


def records(city, snapshot, observed, now):
    ttl = int(now*3600)+CONFIG["poll_minutes"]*120
    def item(pk,sk,payload,lifetime=ttl):
        return dict(PK=pk,SK=sk,ttl=lifetime,payload=json.dumps(payload,allow_nan=False,separators=(",",":")))
    pk = "CITY#"+city["id"]
    for m in observed:
        yield item(pk,"OBS#"+m["station_last_reported_utc"]+"#"+str(m["sensor"]),m,int(now*3600)+86400)
    if not snapshot:
        return
    yield item(pk,"NOW",snapshot)
    stamp = snapshot["at"]
    ids = [v["id"] for v in snapshot["venues"]]
    for i,v in enumerate(ids):
        yield item("GROUND#"+v,"FCST#"+stamp,[dict(at=row["at"],**row["points"][i]) for row in snapshot["series"]])
    for key in snapshot["series"][0]["pairs"]:
        i,j = map(int,key.split("/"))
        yield item(f"COMP#{ids[i]}#{ids[j]}",stamp,[dict(at=r["at"],**r["pairs"][key]) for r in snapshot["series"]])


def handler(event=None, context=None):
    global cold
    client = Client()
    table = None
    state_path = CACHE/"sensors.json"
    if os.getenv("TABLE_NAME"):
        import boto3
        table = boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])
        saved = table.get_item(Key={"PK":"INDIA","SK":"POLL"},ConsistentRead=True).get("Item",{})
        state = json.loads(saved.get("payload","{}"))
        previous = state.get("sensors",{})
        client.state = state.get("quota",client.state)
    else:
        previous = json.loads(state_path.read_bytes()) if state_path.exists() else {}
    now = time()/3600
    try:
        monitors,history,qc = observe(client,now,previous)
        write(state_path,history)
        previous = history
    finally:
        if table:
            table.put_item(Item=dict(PK="INDIA",SK="POLL",payload=json.dumps(
                dict(sensors=previous,quota=client.state)),ttl=int(time())+2*86400))
    engine = Engine()
    total = 0
    elapsed = []
    for city in catalogue():
        start = perf_counter()
        snapshot,observed = engine.city(city,monitors,now)
        if snapshot:
            elapsed.append(1000*(perf_counter()-start))
            total+=1
        if table:
            if not snapshot:
                table.delete_item(Key={"PK":"CITY#"+city["id"],"SK":"NOW"})
            with table.batch_writer() as writer:
                for row in records(city,snapshot,observed,now):
                    writer.put_item(Item=row)
        else:
            write(CACHE/"snapshots"/(city["id"]+".json"),snapshot)
    ages = [m["age_min"] for m in monitors]
    audit = dict(at=iso(now),runtime="Lambda" if context else "local",cold=cold,
                 model=engine.model.name,cities=total,stations=len(monitors),qc=qc,
                 age_minutes=np.percentile(ages,[0,50,90,100]).tolist() if ages else [],
                 calls=client.calls,rate_limit=client.state["openaq"].get("headers"),
                 median_city_ms=float(np.median(elapsed)) if elapsed else None)
    cold=False
    write(CACHE/"poll.json",dict(audit,sources=client.provenance))
    print(json.dumps(audit))
    return audit


if __name__=="__main__":
    handler()
