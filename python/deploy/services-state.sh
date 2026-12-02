#!/bin/sh
# Record which services run at startup: ENABLED_SERVICES in
# ~/.config/ai-services/admin.env (ADMIN_CONFIG_DIR to change it),
# read by the admin panel when it starts (admin/server.py). Called by
# deploy/dev.sh up / stop; the panel's Start / Stop do the same.
#
#   deploy/services-state.sh enable llm tts
#   deploy/services-state.sh disable llm
set -eu
cd "$(dirname "$0")/.."
action="$1"; shift
dir="${ADMIN_CONFIG_DIR:-$HOME/.config/ai-services}"
file="$dir/admin.env"
mkdir -p "$dir" && touch "$file"
current="$(sed -n 's/^ENABLED_SERVICES=//p' "$file" | tail -n 1)"
[ -n "$current" ] || current="api,paddle-vl-server,admin"
for service in "$@"; do
    case "$service" in -*|api|paddle-vl-server|admin) continue ;; esac  # flags, and always-on services
    current="$(printf ',%s,' "$current" | sed "s/,$service,/,/g; s/^,//; s/,\$//")"
    [ "$action" = enable ] && current="$current,$service"
done
grep -v '^ENABLED_SERVICES=' "$file" > "$file.tmp" || true
echo "ENABLED_SERVICES=$current" >> "$file.tmp"
mv "$file.tmp" "$file"
echo "at startup: $current"
