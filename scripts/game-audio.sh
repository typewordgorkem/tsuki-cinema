#!/usr/bin/env bash
# Expose the computer's sound as a browser-selectable input for this session.
set -euo pipefail
work=$(mktemp -d)
trap 'exit 0' INT TERM HUP
if [[ $# == 0 ]] && command -v wpexec >/dev/null; then
  # Every program except browsers, so friends in the call don't hear themselves.
  cat >"$work/tsuki.lua" <<'LUA'
local browsers = {
  "^Google Chrome",
  "^Chromium",
  "^Microsoft Edge",
  "^Brave$",
  "^Brave Browser",
  "^Vivaldi",
  "^Opera$",
  "^Firefox",
}
local mix = Node("adapter", {
  ["factory.name"] = "support.null-audio-sink",
  ["media.class"] = "Audio/Source/Virtual",
  ["node.name"] = "tsuki_game",
  ["node.description"] = "Tsuki_Game_Audio_Clean",
  ["audio.position"] = "FL,FR",
  ["priority.session"] = 1,
})
local found = ObjectManager {
  Interest { type = "node" },
  Interest { type = "port" },
}
local links = {}
local function call(node)
  local name = node.properties["application.name"] or ""
  for _, browser in ipairs(browsers) do
    if name:find(browser) then return true end
  end
end
-- Each stream keeps playing where it was; its sound is copied into the mix.
local function wire()
  local id, inputs, playing = mix["bound-id"], {}, {}
  for node in found:iterate { type = "node" } do
    if node.properties["media.class"] == "Stream/Output/Audio" and not call(node) then
      playing[node["bound-id"]] = true
    end
  end
  for port in found:iterate { type = "port" } do
    local p = port.properties
    if tonumber(p["node.id"]) == id and p["port.direction"] == "in" then
      inputs[p["audio.channel"]] = port["bound-id"]
    end
  end
  if not (inputs.FL and inputs.FR) then return end
  for port in found:iterate { type = "port" } do
    local p = port.properties
    local from, serial = tonumber(p["node.id"]), p["object.serial"]
    if playing[from] and p["port.direction"] == "out" and not links[serial] then
      links[serial] = {}
      local channel = p["audio.channel"] or ""
      for side, input in pairs(inputs) do
        -- Left and right stay apart; a centre or mono channel goes to both.
        local other = side == "FL" and "R$" or "L$"
        if not channel:find(other) then
          local link = Link("link-factory", {
            ["link.output.node"] = from,
            ["link.output.port"] = port["bound-id"],
            ["link.input.node"] = id,
            ["link.input.port"] = input,
          })
          link:activate(Feature.Proxy.BOUND)
          table.insert(links[serial], link)
        end
      end
    end
  end
end
found:connect("objects-changed", wire)
mix:activate(Features.ALL, function(_, err)
  if err then
    print(err)
    Core.quit()
  else
    found:activate()
  end
end)
LUA
  wpexec "$work/tsuki.lua" &
  helper=$!
  trap 'kill "$helper" 2>/dev/null || true; rm -r "$work"' EXIT
  sleep 1
  if ! kill -0 "$helper" 2>/dev/null; then
    echo 'Ses girişi açılamadı.' >&2
    echo 'The audio input could not be opened.' >&2
    exit 1
  fi
  about='Tarayıcı dışındaki tüm sesler aktarılır. Tüm ekranı paylaşınca kendiliğinden eklenir.'
  about_en='Everything except browsers is shared. A whole screen adds it by itself.'
else
  rmdir "$work"
  sink=${1:-$(pactl get-default-sink)}
  if ! pactl list short sources | cut -f2 | grep -Fxq -- "$sink.monitor"; then
    echo 'Çıkış bulunamadı. pactl list short sinks ile çıkışları kontrol et.' >&2
    echo 'Output not found. List the outputs with: pactl list short sinks' >&2
    exit 1
  fi
  original=$(pactl get-default-source)
  module=$(pactl load-module module-remap-source master="$sink.monitor" source_name="tsuki_game_$$" source_properties="device.description=Tsuki_Game_Audio priority.session=1")
  trap 'pactl unload-module "$module" || true' EXIT
  if [[ $(pactl get-default-source) == "tsuki_game_$$" ]]; then
    pactl set-default-source "$original"
  fi
  about='Bu çıkıştaki tüm sesler aktarılır. Görüşme sesini başka çıkışa yönlendir.'
  about_en='Everything on this output is shared. Send the call to another output.'
fi
echo 'Ekranını paylaş → Ses ekle → Ses kaynaklarını göster → Tsuki_Game_Audio'
echo "$about"
echo
echo 'Share your screen → Add audio → Show audio sources → Tsuki_Game_Audio'
echo "$about_en"
echo
if [[ -t 0 ]]; then
  read -r -p 'Bitirmek için Enter / Press Enter to finish. ' || true
else
  # Started by a service: stay until it is stopped or PipeWire goes away.
  wait
fi
