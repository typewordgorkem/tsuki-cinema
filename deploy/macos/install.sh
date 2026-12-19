#!/bin/sh
# Installs Tsuki Cinema on a Mac running Docker Desktop: the app runs in a
# container and the TURN relay runs as a launchd agent next to it. Both start
# again after a reboot once the user is logged in. Run it again to update.
#   PUBLIC_IP=203.0.113.7 LAN_IP=192.168.1.146 deploy/macos/install.sh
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

docker build -q -t tsuki-cinema "$repo" >/dev/null
docker rm -f tsuki >/dev/null 2>&1 || true
docker run -d --name tsuki --restart unless-stopped \
  -p "$LAN_IP:8374:8374" \
  -e TURN_URL="turn:$PUBLIC_IP:3478,turn:$PUBLIC_IP:3478?transport=tcp" \
  -e TURN_SECRET="$(cat "$conf/turn-secret")" \
  tsuki-cinema >/dev/null

docker run --rm -v "$repo/deploy/macos/turn:/src" -w /src \
  -e GOOS=darwin -e GOARCH=arm64 -e CGO_ENABLED=0 golang:1.25 \
  go build -trimpath -o tsuki-turn .
mv "$repo/deploy/macos/turn/tsuki-turn" "$conf/tsuki-turn"

label=com.tsuki.turn
plist=$HOME/Library/LaunchAgents/$label.plist
mkdir -p "$(dirname "$plist")"
cat >"$plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key>
  <array>
    <string>$conf/tsuki-turn</string>
    <string>-public-ip</string><string>$PUBLIC_IP</string>
    <string>-secret-file</string><string>$conf/turn-secret</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardErrorPath</key><string>$conf/turn.log</string>
</dict>
</plist>
EOF
launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
# bootout finishes in the background; wait for it before loading again.
for _ in 1 2 3 4 5 6 7 8 9 10; do
  launchctl print "gui/$(id -u)/$label" >/dev/null 2>&1 || break
  sleep 1
done
launchctl bootstrap "gui/$(id -u)" "$plist"
sleep 2
curl -fsS -o /dev/null "http://$LAN_IP:8374/" && echo "App on http://$LAN_IP:8374"
launchctl print "gui/$(id -u)/$label" | grep -q "state = running" &&
  echo "TURN relay on $PUBLIC_IP:3478 (relay ports 49160-49200)"
