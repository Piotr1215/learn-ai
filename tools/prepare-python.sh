#!/usr/bin/env bash
# On the Ubuntu x86_64 runner, install the same CPU wheels for the course
# checks and recording jobs. The lock lists a URL and digest for every wheel.
set -euo pipefail
env_dir="${RUNNER_TEMP:?}/learn-ai-python"
python3.12 -m venv "$env_dir"
echo 'uv==0.14.0 --hash=sha256:db600d1278ae358b79cad74f956e1e147a9d234303dbf67c2749bb9f0446bb66' |
  "$env_dir/bin/pip" install --quiet --no-deps --only-binary=:all: --require-hashes -r -
"$env_dir/bin/uv" --preview-features pylock pip install --python "$env_dir/bin/python" \
  --no-index --only-binary :all: --require-hashes -r .github/pylock.record.toml
"$env_dir/bin/pip" check
