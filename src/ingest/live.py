from collections import Counter, defaultdict
from math import radians, sin, cos
from src.qc import concentration, reject, stuck
from src.settings import CONFIG, hour, iso


def observe(client, now, previous):
    locations = client.locations()
    index = {(loc["id"],s["id"]):(loc,s["parameter"]) for loc in locations
             if loc["isMonitor"] for s in loc["sensors"]}
    counts, reports, lineage = Counter(), defaultdict(dict), defaultdict(set)
    for parameter in (2,1,34,22):
        for record in client.latest(parameter,int(now)-CONFIG["max_age_hr"]):
            ids = record["locationsId"],record["sensorsId"]
            if ids not in index:
                continue
            loc, meta = index[ids]
            if meta["id"]!=parameter:
                continue
            coords = loc["coordinates"]
            key = f'{coords["latitude"]:.4f}/{coords["longitude"]:.4f}'
            stamp = record["datetime"]["utc"]
            t = hour(stamp)
            if t>now or now-t>CONFIG["max_age_hr"]:
                counts["out_of_window"]+=1
                continue
            if parameter==2:
                lineage[key].add(str(ids[1]))
            if parameter in (1,2):
                value = concentration(record["value"],meta["units"])
            elif meta["units"]==("m/s" if parameter==34 else "deg"):
                value = record["value"]
            else:
                continue
            if value is None:
                counts["invalid"]+=1
                continue
            if parameter in reports[key]:
                counts["deduplicated"]+=1
                if t<=reports[key][parameter][0]:
                    continue
            reports[key][parameter] = (t,value,loc,stamp,ids[1])
    observations, state = [],dict(previous)
    for key,params in reports.items():
        if 2 not in params:
            continue
        t,pm,loc,stamp,sensor = params[2]
        old = previous.get(key,{})
        same = lambda pid: params[pid][1] if pid in params and params[pid][0]==t else None
        reason = reject(pm,same(1))
        if reason:
            counts[reason]+=1
            continue
        speed,direction = same(34),same(22)
        if speed is None or direction is None or not (0 <= speed <= 100 and 0 <= direction <= 360):
            counts["missing_wind"]+=1
            speed,direction = 0.,0.
        sensors = sorted(lineage[key].union(old.get("sensors",[])))
        run, frozen = stuck(old.get("run",0),(old.get("bucket"),old.get("pm")),int(t),pm)
        if old.get("bucket")==int(t) and old.get("pm")==pm:
            run = old["run"]
            frozen = run>=6
        state[key] = dict(sensors=sensors,bucket=int(t),run=run,pm=pm)
        if frozen:
            counts["stuck"]+=1
            continue
        observations.append(dict(id=loc["id"],sensor=sensor,lineage=sensors,pm=pm,
            lat=loc["coordinates"]["latitude"],lon=loc["coordinates"]["longitude"],
            station_last_reported_utc=stamp,t=t,age_min=round((now-t)*60,2),
            u=-speed*sin(radians(direction)),v=-speed*cos(radians(direction)),
            name=loc["name"],provider=loc["provider"],licenses=loc.get("licenses")))
    return observations,state,counts
