"""Small, bounded public clients. No keys in URLs, cache IDs, logs or errors."""
from collections import Counter
import hashlib
import json
import math
from time import time
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, build_opener, HTTPRedirectHandler

from src.settings import CACHE, api_key, hour, iso, write

BASE = "https://api.openaq.org/v3/"
WEATHER = ("boundary_layer_height", "wind_speed_10m", "wind_direction_10m",
           "temperature_2m", "relative_humidity_2m", "precipitation")
LIMITS = {"openaq": [(60, 60), (3600, 2000)],
          "meteo": [(60, 600), (3600, 5000), (86400, 9999), (31*86400, 300000)],
          "nasa": [(60, 30)]}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None  # Never forward credential-bearing requests to a different endpoint.


class Client:
    def __init__(self, cache=CACHE, clock=time):
        self.cache, self.clock = cache, clock
        self.calls = Counter()
        self.path = cache / "quota.json"
        self.state = json.loads(self.path.read_bytes()) if self.path.exists() else {}
        self.provenance = []

    def reserve(self, name, cost):
        now = self.clock()
        limits = LIMITS[name]
        state = self.state.setdefault(name, {"usage": []})
        usage = [(t, c) for t, c in state["usage"] if now-t < limits[-1][0]]
        if state.get("pause", 0) > now or any(
            sum(c for t, c in usage if now-t < period) + cost > cap for period, cap in limits
        ):
            raise RuntimeError(f"{name} quota paused, retry next cycle")
        state["usage"] = usage + [(now, cost)]
        write(self.path, self.state)
        self.calls[name] += 1

    def get(self, name, endpoint, params, ttl=900, cost=1):
        url = endpoint + "?" + urlencode(params)
        path = self.cache / (hashlib.sha256(url.encode()).hexdigest() + ".json")
        if path.exists():
            cached = json.loads(path.read_bytes())
            if self.clock() - cached["received"] < ttl:
                self.provenance.append(cached["source"])
                return cached
        headers = {"User-Agent": "ClearOver/1 India practice planner"}
        if name == "openaq":
            if not endpoint.startswith(BASE):
                raise ValueError("Unexpected host")
            headers["X-API-Key"] = api_key()
        self.reserve(name, cost)
        try:
            with build_opener(NoRedirect()).open(Request(url, headers=headers), timeout=14) as res:
                self.record_headers(name, res.headers)
                body = json.load(res)
        except HTTPError as err:
            self.record_headers(name, err.headers, err.code == 429)
            raise RuntimeError(f"{name} HTTP {err.code}, retry next cycle") from None
        stamp = self.clock()
        result = {"received": stamp, "source": {"url": url, "at": iso(stamp/3600)}, "body": body}
        write(path, result)
        self.provenance.append(result["source"])
        return result

    def record_headers(self, name, headers, limited=False):
        state = self.state[name]
        quota = {k: float(headers["x-ratelimit-"+k]) for k in ("limit", "used", "remaining", "reset")
                 if headers.get("x-ratelimit-"+k, "").replace(".", "", 1).isdigit()}
        if quota:
            state["headers"] = quota
        if limited or quota.get("remaining", 1) <= 0:
            retry = headers.get("Retry-After", "")
            state["pause"] = self.clock() + max(60, quota.get("reset", 0), int(retry) if retry.isdigit() else 0)
        write(self.path, self.state)

    def pages(self, route, ttl=900, **query):
        for page in range(1, 51):
            body = self.get("openaq", BASE+route, dict(query, page=page, limit=1000), ttl)["body"]
            yield from body["results"]
            if len(body["results"]) < 1000:
                return
        raise RuntimeError("OpenAQ pagination incomplete")

    def locations(self, location=None):
        if location:
            return list(self.pages(f"locations/{int(location)}", 86400))
        return [r for r in self.pages("locations", 86400, iso="IN", parameters_id=2)
                if r["country"]["code"] == "IN" and r["coordinates"] and not r["isMobile"]]

    def latest(self, parameter, since):
        # Latest ignores country filters. Match sensor and location to the Indian inventory.
        return self.pages(f"parameters/{int(parameter)}/latest", datetime_min=iso(since))

    def measurements(self, sensor, start, end):
        return self.pages(f"sensors/{int(sensor)}/measurements", datetime_from=start, datetime_to=end)

    def geos(self, lat, lon, run="latest"):
        record = self.get("nasa", "https://fluid.nccs.nasa.gov/cf/api/fcast/",
                          dict(product="PM25", start_date=run, lat=lat, lon=lon), 21600)
        data = record["body"]
        s = data["schema"]
        key = "PM25_RH35"
        if s["version"] != "v2" or s["units"][key] != "ug/m3":
            raise ValueError("Unexpected GEOS-CF version or PM units")
        issued = hour(s["forecast initialization time"]+"Z")
        return [{"t": hour(t+"Z"), "geos": v, "run": issued, "available": record["received"]/3600}
                for t, v in zip(data["time"], data["values"][key], strict=True)
                if v is not None and 0 <= v < float(s["missing value"])]

    def meteo(self, points, kind, start=None, end=None):
        archive = kind == "archive"
        aq = kind == "cams"
        endpoint = ("air-quality-api.open-meteo.com/v1/air-quality" if aq else
                    "archive-api.open-meteo.com/v1/archive" if archive else "api.open-meteo.com/v1/forecast")
        fields = ("pm2_5",) if aq else WEATHER[1:] if archive else WEATHER
        params = {"latitude": ",".join(str(p["lat"]) for p in points),
                  "longitude": ",".join(str(p["lon"]) for p in points), "hourly": ",".join(fields)}
        params.update({"domains": "cams_global"} if aq else {"wind_speed_unit": "ms"})
        days = 6
        if start and end:
            params.update(start_date=start, end_date=end)
            days = 1 + (hour(end+"T00:00Z")-hour(start+"T00:00Z"))/24
        elif archive:
            raise ValueError("ERA5 requires explicit dates")
        else:
            params.update(forecast_days=5, past_days=1)
        if archive:
            params["models"] = "era5"
        rec = self.get("meteo", "https://"+endpoint, params, 3600,
                       len(points)*max(1, math.ceil(days/14)))
        for point, data in zip(points, rec["body"] if isinstance(rec["body"], list) else [rec["body"]], strict=True):
            if aq and data["hourly_units"]["pm2_5"] not in ("μg/m³", "µg/m³"):
                raise ValueError("Unexpected CAMS units")
            for i, stamp in enumerate(data["hourly"]["time"]):
                vals = {("cams" if aq else f): data["hourly"][f][i] for f in fields}
                if all(v is not None and math.isfinite(v) for v in vals.values()):
                    yield dict(vals, id=point["id"], t=hour(stamp+"Z"), available=rec["received"]/3600)
