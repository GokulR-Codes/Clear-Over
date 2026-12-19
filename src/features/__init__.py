"""Dense arrays, first six columns always describe a site and reporting hour."""
import numpy as np
from src.ingest.providers import WEATHER

T, LAT, LON, PM, U, V, CAMS, GEOS = range(8)
CORE = ["t", "lat", "lon", "pm", "u", "v"]


def attach(rows, snapshots, issued):
    """Join by site and valid hour, respecting actual receipt even for revised runs."""
    lookup = {}
    for s in sorted(snapshots, key=lambda x: x["available"]):
        if max(s["available"], s.get("run", -np.inf)) <= issued:
            lookup.setdefault((s["id"], s["t"]), {}).update(s)
    output = []
    for row in rows:
        t, site = row["t"], row["id"]
        try:
            now = lookup[site,t]
            levels = [np.log1p(now[k]) for k in ("cams", "geos")]
            changes = [np.log1p(now[k])-np.log1p(lookup[site,t-lag][k])
                       for k in ("cams", "geos") for lag in (3,6)]
            blh, w, direction, temp, rh, rain = (now[k] for k in WEATHER)
            rad = np.deg2rad(direction)
            u, v = -w*np.sin(rad), -w*np.cos(rad)
            dense = [t,row["lat"],row["lon"],row.get("pm", np.nan),u,v,*levels,*changes,
                     blh,1/max(blh,10),w,u,v,temp,rh,rain]
        except KeyError as exc:
            raise ValueError("Incomplete as-issued feature history") from exc
        if not np.isfinite(dense[4:]).all():
            raise ValueError("Nonfinite feature")
        output.append(dense)
    return np.asarray(output, float)


def design(rows):
    local = rows[:,T] + 5.5
    phase = local * (2*np.pi/24)
    annual = local * (2*np.pi/(365.25*24))
    return np.column_stack((rows[:,LAT:LON+1], np.sin(phase), np.cos(phase),
                            (local//24 + 3)%7 >= 5, np.sin(annual), np.cos(annual), rows[:,6:]))


def positions(rows, origin, adv=0., target=0.):
    x = rows[:,LON] * (111.195*np.cos(np.deg2rad(origin)))
    y = rows[:,LAT] * 111.195
    uv = np.nan_to_num(rows[:,U:V+1])
    return np.column_stack((x, y)) + 3.6 * adv * uv * (target-rows[:,T,None])
