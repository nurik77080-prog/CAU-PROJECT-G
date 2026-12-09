#!/bin/bash
# AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
set -eu

script_dir="$(CDPATH= cd "$(dirname "$0")" && pwd)"

if [ "$(uname -s)" != "Darwin" ]; then
    printf '%s\n' "Bu fayl macOS uchun. Windowsda other/RunWebsite.bat ni ishlating." >&2
    exit 1
fi

if ! command -v node >/dev/null 2>&1; then
    printf '%s\n' "Node.js topilmadi. https://nodejs.org/ saytidan macOS uchun LTS versiyasini o'rnating." "Keyin Terminalni qayta oching." >&2
    exit 1
fi

if ! node -e "if (process.platform !== 'darwin') process.exit(1)"; then
    printf '%s\n' "macOS uchun Node.js kerak. node --version buyrug'ini tekshiring." >&2
    exit 1
fi

/bin/bash "$script_dir/Build.sh"
cd "$script_dir"
exec node web/server.cjs --open
