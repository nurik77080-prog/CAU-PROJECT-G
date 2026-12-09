#!/bin/bash
# AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
set -eu

script_dir="$(CDPATH= cd "$(dirname "$0")" && pwd)"
project_root="$(dirname "$script_dir")"

/bin/bash "$script_dir/Build.sh"
cd "$project_root"
exec "$script_dir/bin/main"
