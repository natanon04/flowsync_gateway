#!/bin/sh
set -eu
export LC_ALL=C
options=/data/options.json
[ -r "$options" ] || { echo 'FlowSync: missing options' >&2; exit 1; }
host=$(jq -er '.hostname | select(type == "string")' "$options") || exit 1
api=$(jq -er '.api_hostname | select(type == "string")' "$options") || exit 1
# Only DNS names; do not allow URLs, ports, whitespace or Caddyfile syntax.
validate_hostname() {
  case "$1" in *[!a-z0-9.-]*|'') return 1 ;; esac
  [ "${#1}" -le 253 ] && printf '%s\n' "$1" | grep -Eq '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$'
}
validate_hostname "$host" || { echo 'FlowSync: invalid gateway hostname' >&2; exit 1; }
validate_hostname "$api" || { echo 'FlowSync: invalid API hostname' >&2; exit 1; }
cert=/ssl/flowsync/fullchain.pem
key=/ssl/flowsync/privkey.pem
[ -r "$cert" ] && [ -r "$key" ] || { echo 'FlowSync: TLS certificate or key missing' >&2; exit 1; }
openssl x509 -in "$cert" -noout -checkend 0 >/dev/null 2>&1 || { echo 'FlowSync: invalid or expired TLS certificate' >&2; exit 1; }
openssl x509 -in "$cert" -noout -checkhost "$host" | grep -q 'does match certificate' || { echo 'FlowSync: TLS certificate does not match hostname' >&2; exit 1; }
export FLOWSYNC_HOST="$host" FLOWSYNC_PORT=8443 FLOWSYNC_TLS_CERT="$cert" FLOWSYNC_TLS_KEY="$key" FLOWSYNC_API_UPSTREAM="$api:8099"
exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
