"""Prospective, keyless forecast archive. One bounded batch per call, outside Lambda."""
import argparse
from collections import defaultdict
import json
from time import time
from src.ingest.providers import Client
from src.settings import CACHE, write


def collect(points, client):
    for kind in ("weather","cams"):
        yield from client.meteo(points,kind)
    for point in points:
        # GEOS reports half-hour centres. Use the most recent centre at or before the UTC hour.
        for row in client.geos(point["lat"],point["lon"]):
            yield dict(row,id=point["id"],t=int(row["t"]+.5))


def capture(batch, count):
    import pandas as pd
    path = CACHE/"hours.csv.gz"
    if not path.exists():
        raise SystemExit("NOT RUN. Run python -m src.ingest.archive for the station index first.")
    stations = pd.read_csv(path,usecols=["loc","lat","lon"]).drop_duplicates().sort_values("loc")
    points = stations.rename(columns={"loc":"id"}).to_dict("records")[batch*count:(batch+1)*count]
    if not points:
        raise SystemExit("No further batches.")
    client = Client()
    rows = list(collect(points,client))
    write(CACHE/"regional"/f"{int(time())}-{batch}.json",
          dict(rows=rows,sources=client.provenance,calls=client.calls))
    print(len(points),"stations",len(rows),"as-received regional rows",client.calls)


def aligned(frame):
    """Construct dense, causal features *before* generating any evaluation masks."""
    import pandas as pd
    from src.features import attach
    snapshots = defaultdict(list)
    for path in sorted((CACHE/"regional").glob("*.json")):
        for row in json.loads(path.read_bytes())["rows"]:
            snapshots[row["id"],row["t"]].append(row)
    keep,features = [],[]
    for idx,row in frame.iterrows():
        t,loc = row.t,row["loc"]
        inputs = [x for lag in (0,3,6) for x in snapshots.get((loc,t-lag),())]
        if not inputs:
            continue
        try:
            dense = attach([dict(t=t,id=loc,lat=row.lat,lon=row.lon,pm=row.pm)],inputs,t)[0]
        except ValueError:
            continue
        keep.append(idx)
        features.append(dense[6:])
    if not keep:
        raise ValueError("NOT RUN. Collect time-stamped regional runs before all three split windows.")
    extra=pd.DataFrame(features,index=keep,columns=[f"feature_{i}" for i in range(len(features[0]))])
    return frame.loc[keep].join(extra)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--batch",type=int,default=0)
    parser.add_argument("--count",type=int,choices=range(1,21),default=10)
    args=parser.parse_args()
    capture(args.batch,args.count)
