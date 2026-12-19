import json
import os
from pathlib import Path
import subprocess
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "config/city.yaml").read_text())
CACHE = Path(os.getenv("AIR_CACHE", ROOT / ".cache/india"))
RESULTS = ROOT / "docs/results"


def catalogue():
    path = ROOT / "config/venues.json"
    if path.exists():  # generated for Lambda, never another hand-edited registry
        return json.loads(path.read_bytes())
    code = ("import {INDIA_CITIES} from './" + CONFIG["catalogue"] +
            "'; console.log(JSON.stringify(INDIA_CITIES))")
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", code], cwd=ROOT))


def api_key():
    key = os.getenv("OPENAQ_API_KEY")
    if key:
        return key
    if os.getenv("OPENAQ_PARAMETER"):
        import boto3
        return boto3.client("ssm").get_parameter(
            Name=os.environ["OPENAQ_PARAMETER"], WithDecryption=True)["Parameter"]["Value"]
    path = ROOT / ".env"
    if path.exists():
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            if line.startswith("OPENAQ_API_KEY="):
                return line.split("=", 1)[1].strip().strip("'\"")
    raise RuntimeError("NOT RUN. Set OPENAQ_API_KEY in the ignored root .env or OPENAQ_PARAMETER in Lambda.")


def hour(value):
    dt = datetime.fromisoformat(value)
    if dt.tzinfo is None:
        raise ValueError("Timestamp needs a timezone")
    return dt.timestamp() / 3600


def iso(t):
    return datetime.fromtimestamp(t * 3600, timezone.utc).isoformat().replace("+00:00", "Z")


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(value, allow_nan=False, separators=(",", ":")), encoding="utf8")
    tmp.replace(path)
