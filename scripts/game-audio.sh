#!/usr/bin/env bash
# Expose a playback monitor as a browser-selectable input for this session.
set -euo pipefail
sink=${1:-$(pactl get-default-sink)}
if ! pactl list short sources | cut -f2 | grep -Fxq -- "$sink.monitor"; then
  echo 'Çıkış bulunamadı. pactl list short sinks ile çıkışları kontrol et.' >&2
  echo 'Output not found. List the outputs with: pactl list short sinks' >&2
  exit 1
fi
original=$(pactl get-default-source)
module=$(pactl load-module module-remap-source master="$sink.monitor" source_name="tsuki_game_$$" source_properties="device.description=Tsuki_Game_Audio priority.session=1")
cleanup() {
  pactl unload-module "$module" || true
}
trap cleanup EXIT
trap 'exit 0' INT TERM HUP
if [[ $(pactl get-default-source) == "tsuki_game_$$" ]]; then
  pactl set-default-source "$original"
fi
echo 'Ses ekle → Ses kaynaklarını göster → Tsuki_Game_Audio'
echo 'Bu çıkıştaki tüm sesler aktarılır. Görüşme sesini başka çıkışa yönlendir.'
echo
echo 'Add audio → Show audio sources → Tsuki_Game_Audio'
echo 'Everything on this output is shared. Send the call to another output.'
echo
read -r -p 'Bitirmek için Enter / Press Enter to finish. ' || true
