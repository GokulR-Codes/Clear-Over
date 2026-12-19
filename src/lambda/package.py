"""Build only the Linux inference asset; no credentials, evaluation dependencies or archives."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
from src.settings import ROOT, catalogue, write

LIMIT = 262144000
ASSET = ROOT/".cache/lambda"
FILES = ["src/settings.py","src/ingest/providers.py","src/ingest/live.py","src/qc/__init__.py",
         "src/features/__init__.py","src/models/__init__.py","src/models/forecast.py",
         "src/models/calibration.py","src/models/trend.py","src/lambda/handler.py",
         "config/city.yaml","artifacts/india.json"]


def check(paths):
    total = 0
    for folder in paths:
        if not folder.is_dir():
            raise SystemExit("Missing unzipped directory " + str(folder))
        total += sum(f.stat().st_size for f in folder.rglob("*") if f.is_file())
    if not 0 < total < LIMIT:
        raise SystemExit(f"Invalid Lambda payload size {total} bytes")
    print(f"Unzipped with supplied layers: {total} bytes")
    return total


def build():
    if not (ASSET/"scipy").exists() or not (ASSET/"numpy").exists():
        subprocess.run([sys.executable,"-m","pip","install","--no-compile","--target",str(ASSET),
                        "--platform","manylinux2014_x86_64","--python-version","3.12","--only-binary=:all:",
                        "numpy==2.2.6","scipy==1.15.3"], check=True)
    for name in FILES:
        path = ASSET/name
        path.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(ROOT/name,path)
    write(ASSET/"config/venues.json",catalogue())
    write(ROOT/".cache/size.json",dict(unzipped_bytes=check([ASSET]),layers=0))


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",nargs="+",type=Path)
    args=parser.parse_args()
    if args.check:
        check(args.check)
    else:
        build()
