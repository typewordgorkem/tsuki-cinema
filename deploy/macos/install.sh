#!/bin/sh
# Installs Tsuki on a Mac running Docker Desktop: the app runs in a
# container; the TURN relay and the MediaMTX relay for OBS streams run as
# launchd agents next to it. All start again after a reboot once the user is
# logged in. Run it again to update.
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
  -e MEDIA_URL=http://host.docker.internal:8889 \
  tsuki-cinema >/dev/null

docker run --rm -v "$repo/deploy/macos/turn:/src" -w /src \
  -e GOOS=darwin -e GOARCH=arm64 -e CGO_ENABLED=0 golang:1.25 \
  go build -trimpath -o tsuki-turn .
mv "$repo/deploy/macos/turn/tsuki-turn" "$conf/tsuki-turn"

# MediaMTX is pinned and checked against its release digest.
mtx=v1.22.1
mtx_sum=eb73011e3fc8ad2e709bf962e7101417cfcf700d465125d55686bbe6a50e85ce
if [ "$(cat "$conf/mediamtx.version" 2>/dev/null)" != "$mtx" ]; then
  tmp=$(mktemp -d)
  curl -fsSL -o "$tmp/mtx.tar.gz" \
    "https://github.com/bluenviron/mediamtx/releases/download/$mtx/mediamtx_${mtx}_darwin_arm64.tar.gz"
  echo "$mtx_sum  $tmp/mtx.tar.gz" | shasum -a 256 -c - >/dev/null
  tar -xzf "$tmp/mtx.tar.gz" -C "$tmp" mediamtx
  mv "$tmp/mediamtx" "$conf/mediamtx"
  rm -rf "$tmp"
  echo "$mtx" >"$conf/mediamtx.version"
fi
sed "s/^webrtcAdditionalHosts: \[\]\$/webrtcAdditionalHosts: [$PUBLIC_IP, $LAN_IP]/" \
  "$repo/deploy/macos/mediamtx.yml" >"$conf/mediamtx.yml"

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
agent com.tsuki.media "$conf/mediamtx" "$conf/mediamtx.yml"
sleep 2
curl -fsS -o /dev/null "http://$LAN_IP:8374/" && echo "App on http://$LAN_IP:8374"
running com.tsuki.turn &&
  echo "TURN relay on $PUBLIC_IP:3478 (relay ports 49160-49200)"
running com.tsuki.media && echo "OBS relay on UDP $PUBLIC_IP:8189"
