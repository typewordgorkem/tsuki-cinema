#!/bin/sh
# Installs Tsuki on a Mac running Docker Desktop: the app runs in a
# container next to a MediaMTX container that relays OBS streams, and the TURN
# relay runs as a launchd agent. All start again after a reboot once the user
# is logged in. Run it again to update.
#   PUBLIC_IP=203.0.113.7 LAN_IP=192.168.50.10 deploy/macos/install.sh
set -eu
export PATH=/usr/local/bin:/opt/homebrew/bin:$PATH
: "${PUBLIC_IP:?router public IPv4}"
: "${LAN_IP:?LAN IPv4 of this Mac}"
repo=$(cd "$(dirname "$0")/../.." && pwd)
conf=$HOME/.config/tsuki
mkdir -p "$conf"
chmod 700 "$conf"
if [ ! -s "$conf/turn-secret" ]; then
  (umask 077 && openssl rand -hex 32 >"$conf/turn-secret")
fi

# MediaMTX runs in Docker: started by launchd, macOS kept it from answering
# WebRTC clients on the local network, such as OBS on the next computer.
sed -e "s/^webrtcAdditionalHosts: \[\]\$/webrtcAdditionalHosts: [$PUBLIC_IP, $LAN_IP]/" \
  -e "s/^webrtcAddress: .*/webrtcAddress: :8889/" \
  -e "s/^webrtcIPsFromInterfaces: true/webrtcIPsFromInterfaces: false/" \
  "$repo/deploy/macos/mediamtx.yml" >"$conf/mediamtx.yml"
docker network create tsuki >/dev/null 2>&1 || true
docker rm -f tsuki-media >/dev/null 2>&1 || true
docker run -d --name tsuki-media --restart unless-stopped --network tsuki \
  -p 8189:8189/udp -v "$conf/mediamtx.yml:/mediamtx.yml:ro" \
  bluenviron/mediamtx:1.22.1@sha256:6f34ff2cb70de9822abf090b51e9a99cebf90f763b764e2364931df9cc27219a \
  >/dev/null

# Optional: a YouTube Data API key in this file turns on search in the room.
set --
[ -s "$conf/youtube-key" ] && set -- -e YOUTUBE_KEY="$(cat "$conf/youtube-key")"
docker build -q --build-arg TSUKI_BUILD="$(git -C "$repo" rev-parse --short=12 HEAD || echo dev)" -t tsuki-cinema "$repo" >/dev/null
docker rm -f tsuki >/dev/null 2>&1 || true
docker run -d --name tsuki --restart unless-stopped --network tsuki \
  -p "$LAN_IP:8374:8374" \
  -e TURN_URL="turn:$PUBLIC_IP:3478,turn:$PUBLIC_IP:3478?transport=tcp" \
  -e TURN_SECRET="$(cat "$conf/turn-secret")" \
  -e MEDIA_URL=http://tsuki-media:8889 "$@" \
  tsuki-cinema >/dev/null
# A tunnel container that reaches the app through LAN_IP goes out and back in
# through Docker Desktop, which stalls for seconds at a time. Where the internal
# network "tsuki-tunnel" exists, the app answers at LAN_IP on it directly.
if docker network inspect tsuki-tunnel >/dev/null 2>&1; then
  docker network connect --ip "$LAN_IP" tsuki-tunnel tsuki
fi

docker run --rm -v "$repo/deploy/macos/turn:/src" -w /src \
  -e GOOS=darwin -e GOARCH=arm64 -e CGO_ENABLED=0 golang:1.25 \
  go build -trimpath -o tsuki-turn .
mv "$repo/deploy/macos/turn/tsuki-turn" "$conf/tsuki-turn"

# Writes a launchd agent that keeps a program running and (re)loads it.
agent() {
  label=$1
  shift
  plist=$HOME/Library/LaunchAgents/$label.plist
  mkdir -p "$(dirname "$plist")"
  {
    cat <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key>
  <array>
EOF
    for arg; do printf '    <string>%s</string>\n' "$arg"; done
    cat <<EOF
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardErrorPath</key><string>$conf/$label.log</string>
</dict>
</plist>
EOF
  } >"$plist"
  launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
  # bootout finishes in the background; wait for it before loading again.
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    launchctl print "gui/$(id -u)/$label" >/dev/null 2>&1 || break
    sleep 1
  done
  launchctl bootstrap "gui/$(id -u)" "$plist"
}
running() {
  launchctl print "gui/$(id -u)/$1" | grep -q "state = running"
}
agent com.tsuki.turn "$conf/tsuki-turn" -public-ip "$PUBLIC_IP" \
  -secret-file "$conf/turn-secret"
# An earlier version ran MediaMTX as a launchd agent.
launchctl bootout "gui/$(id -u)/com.tsuki.media" 2>/dev/null || true
rm -f "$HOME/Library/LaunchAgents/com.tsuki.media.plist" "$conf/mediamtx" \
  "$conf/mediamtx.version" "$conf/com.tsuki.media.log"
sleep 2
curl -fsS -o /dev/null "http://$LAN_IP:8374/" && echo "App on http://$LAN_IP:8374"
running com.tsuki.turn &&
  echo "TURN relay on $PUBLIC_IP:3478 (relay ports 49160-49200)"
docker ps --filter name=tsuki-media --filter status=running -q | grep -q . &&
  echo "OBS relay on UDP $PUBLIC_IP:8189"
