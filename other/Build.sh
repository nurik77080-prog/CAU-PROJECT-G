#!/bin/bash
# AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
set -eu

script_dir="$(CDPATH= cd "$(dirname "$0")" && pwd)"
project_root="$(dirname "$script_dir")"

if [ "$(uname -s)" != "Darwin" ]; then
    printf '%s\n' "Bu fayl macOS uchun. Windowsda other/Build.bat ni ishlating." >&2
    exit 1
fi

if ! /usr/bin/xcode-select -p >/dev/null 2>&1 || ! /usr/bin/xcrun --find clang++ >/dev/null 2>&1; then
    printf '%s\n' "Avval Terminalda xcode-select --install ni bajaring." "O'rnatish tugagach, shu buyruqni qayta ishga tushiring." >&2
    exit 1
fi

mkdir -p "$script_dir/bin"
cd "$project_root"
/usr/bin/clang++ -std=c++17 main.cpp -o "$script_dir/bin/main"
printf '%s\n' "C++ tayyor: other/bin/main"
