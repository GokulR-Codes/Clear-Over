#!/bin/sh
set -eu
# Pass unzipped function directory followed by any unzipped layers.
python -m src.lambda.package --check "$@"
