#!/usr/bin/env bash
# Run inside a fresh Linux network namespace. Never shape the host's network.
set -eu
if [ "${1:-}" != "--isolated" ]; then
  export ORIGINAL_NETNS="$(readlink /proc/self/ns/net)"
  exec unshare -Urn bash "$0" --isolated
fi
test -n "${ORIGINAL_NETNS:-}"
test "$ORIGINAL_NETNS" != "$(readlink /proc/self/ns/net)"
ip link set lo up
ip link add test0 type dummy
ip addr add 192.0.2.2/24 dev test0
ip link set test0 up
ip route add default dev test0
tc qdisc add dev lo root netem delay 18ms
node server.mjs &
pid=$!
trap 'kill "$pid"' EXIT
TSUKI_NETNS=1 node tests/network.cjs
