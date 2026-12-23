# Tsuki 🌙

[Open Tsuki](https://tsuki.gorkemagkurt.workers.dev/) · [Download Tsuki Sync](https://github.com/typewordgorkem/tsuki-cinema/releases/latest) · [Browser checks](https://github.com/typewordgorkem/tsuki-cinema/actions/workflows/test.yml)

Watch a film or share a game with up to four guests. Video calls, chat and reactions stay in the room. [Open Tsuki](https://tsuki.gorkemagkurt.workers.dev/) to start a private room in your browser, or [run it yourself](#self-hosting).

## Start a watch party

1. Open [Tsuki](https://tsuki.gorkemagkurt.workers.dev/) or your own server, choose a nickname and avatar, then click **Invite friends**. Pick **Mic** or **Camera** first if you want them on when you join. Send the private link to your guests. Your room keeps the same link in this browser, so guests can use it again next time. On devices with a share menu, **Send with an app** passes it on directly.
2. Keep the host tab open. Reloading it interrupts the room for a moment, so the browser asks first. Guests reconnect by themselves. A second host tab gets a temporary room. A guest can reload at any time and the share continues. A guest’s microphone and camera come back on if they were on before the reload.
3. Click **Choose a film**, paste a link and select **Watch together**. If the browser blocks playback with sound, click play once in that browser.

Use **Choose and test devices** before joining, or **More → Choose mic and camera** later, to pick devices and check the microphone level.

Click **?** for help. Use the header to change the language and theme. Tsuki remembers those choices and your profile in this browser. Hover over a participant or tap their tile to set their volume.

## Choose a video

| Source                                                     | How it plays                                                                                                                |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| YouTube, Vimeo, Twitch channels and VODs                   | Each viewer loads an embedded player. The provider must allow embedding. Live channels have no shared seek position.        |
| Direct HTTPS MP4, WebM or M4V link                         | Each browser loads the same URL. Everyone needs access and a compatible codec.                                              |
| Local video file                                           | One browser streams the file. Everyone can play, pause and seek. This requires browser support for `video.captureStream()`. |
| Netflix, Apple TV and other services with separate players | Each person opens the title in their own account. Use the countdown or [link the tabs](#link-the-tabs).                     |

### Playback and queue

Everyone can play, pause and seek a supported movie. Open **Choose a film** and use **Add to queue** to append a video link without interrupting playback. The queue shows who added each video. Everyone can vote, and a vote moves a video past those with fewer votes. The host can also reorder, remove or play entries. When a movie ends and one video is waiting, it starts after five seconds. With several waiting and guests in the room, everyone votes for 15 seconds and the winner plays. Anyone can start the next video sooner or hold it.

Change the playback speed for everyone under **More**. It works for YouTube, direct links and local files, not for Vimeo or Twitch.

Paste a link anywhere in the room to open it. When a video ends, the end screen leads straight to the next choice. A server with a YouTube key also searches YouTube by name inside the room (see [YouTube search](#youtube-search)).

Click the Tsuki logo to go back to the home screen. The host closes the film for everyone and keeps the room open. A guest leaves the room. Tsuki asks first in both cases. When the host leaves, the room closes and guests are told.

When a guest wants to replace a playing title, the room votes. The person asking counts as a yes, and more than half of the room must agree. Otherwise the current video stays. The host decides about screen shares. A screen share still needs the guest to select a source in the browser. Canceling leaves the movie running. When the share stops, the room returns to the paused movie with its captions and queue. Live streams have no fixed return position. A local file needs its sender to stay in the room. Separate provider tabs need Tsuki Sync for automatic pause and seek.

For direct links, the host can add SRT or WebVTT captions up to 600 KB. For a local file, the sender can add them. Each viewer can hide captions or adjust their timing in half-second steps.

### Arrange your view

Start a movie to expand the stage. Under **More → Cameras**, put the cameras over the video, in a row on top, beside it or in a grid, or hide them. The slider there sets their size, also when nothing is playing. While the cameras are over the video, drag them anywhere. Near a corner or an edge they snap to it, and your place is remembered. You can also hide your own picture there while the others still see you. Your layout stays on your device. On a narrow screen, cameras sit below the movie.

**More → Show the video in a small window** keeps the film in a corner while you use other windows. YouTube and other embedded players shrink inside the page instead, and you can drag them.

Choose a **Camera effect** in **More → Choose mic and camera** to blur your background or add a filter. It runs on your device before anything is sent. If your computer is too slow for the blur, the camera turns off so your room stays hidden.

### Draw and write notes

**More → Draw and write notes** puts a board over the video with free space at the edges. Everyone sees your marks at the same place in the picture, unless you clear **Everyone sees it**. You can clear your own marks, and the host can clear all of them.

### Chat

Links in messages open in a new tab. Pick emoji from the smiley or type a name such as `:heart:`. You can add your own small pictures as emotes. Messages starting with `!` are commands.

| Command                          | Action                                                          |
| -------------------------------- | --------------------------------------------------------------- |
| `!youtube <link>`                | Open a YouTube video, or ask the room when something is playing |
| `!play <link>`                   | The same for any supported link                                 |
| `!queue <link>`                  | Add a video to the queue                                        |
| `!skip`, `!stop`, `!kick <name>` | For the host only                                               |
| `!clear`, `!help`                | Empty your chat view, list the commands                         |

Use **Sound** to adjust each person separately from the movie, even in full screen. The settings affect only what you hear, and this tab remembers them. A green ring marks whoever is talking, and the movie gets quieter while a guest or the host speaks. Turn that off with the checkbox in **Sound**. The slider also drives YouTube, Vimeo and Twitch players. A file, screen or stream that someone shares can go up to 200%. Adjust a film in a linked tab from that tab. Some phones only allow the device volume buttons for videos that play directly.

Use **Full screen** to keep the room controls and cameras available. In a room with company, a player’s own full-screen button opens this view too. The controls disappear after three seconds without movement. Cameras stay in view. On wide screens, the chat lies over the film in full screen. Open it with its button or **T**.

| Key          | Action                                            |
| ------------ | ------------------------------------------------- |
| Space or K   | Play or pause                                     |
| Left / Right | Seek 5 seconds                                    |
| J / L        | Seek 10 seconds                                   |
| C            | Toggle shared subtitles                           |
| M            | Mute or unmute the movie or stream on your device |
| T            | Open or close the chat                            |
| F            | Toggle the room's full-screen view                |

Click the room first if the embedded player has keyboard focus.

## Link the tabs

For a service that requires its own player, everyone should open the same episode and pause. Without the extension, click **Start countdown** and press play at zero.

For automatic sync, each viewer should do the following in desktop Chrome.

1. Download the [latest Tsuki Sync ZIP](https://github.com/typewordgorkem/tsuki-cinema/releases/latest) and extract it. Open `chrome://extensions`, enable **Developer mode**, select **Load unpacked** and choose the folder containing `manifest.json`.
2. Pin Tsuki Sync. Click its icon in the Tsuki room first, then in the tab with the film. The play badge indicates the film is linked.
3. Play, pause or seek in the film tab. Click the icon again to disconnect. Reconnect after reloading a linked page.

The extension sends playback commands. Each viewer still needs their own access to the service. Protected players, ads, inaccessible frames and site changes can prevent sync. The extension also handles quality preferences in YouTube embeds. The floating window keeps cameras and call controls visible over other tabs in browsers with Document Picture-in-Picture.

## Share a screen with sound

Select **Share screen → Choose a screen, window or tab**. Quality and sound sources are under **Quality and sound settings**. Enable audio in the browser picker if offered. Check the stream bar for the sound status. Your microphone is a separate control. Protected content may appear black in screen capture.

If the browser sends a silent screen, click **Add audio → Show audio sources** on the stream bar. Select a loopback input and confirm. This works during a broadcast without restarting video or running OBS. The browser may ask for microphone permission to list and open audio inputs.

Sharing a whole screen with system sound also picks up the voices of the call. Chrome and Edge 141 or later leave them out on Windows 11 and on macOS 14.2 or later. Where the browser cannot, Tsuki drops the system sound and says so, so nobody hears an echo. Tab sound is not affected.

### Linux with PipeWire or PulseAudio

Run [game-audio.sh](scripts/game-audio.sh) in a terminal to add a temporary input.

```sh
bash scripts/game-audio.sh
```

With PipeWire, share a whole screen and Tsuki adds the input by itself once microphone access is allowed. Otherwise choose **Tsuki_Game_Audio** in the audio input list. Leave the terminal open and press Enter when finished.

With PipeWire, the input carries every program except browsers, so the call stays out of it. Notifications are shared. With PulseAudio, or with the name of an output from `pactl list short sinks` as the first argument, **every sound on that output is shared**, including the call. Route the call to another output to avoid echo.

### Quality and OBS

The default target is 1080p60 with a 16 Mbit/s video budget shared across viewers. Each connection starts at a lower rate and backs off when round-trip times rise. The stream bar shows the actual resolution. Hover over it for the frame rate and codec. Automatic codec selection looks for hardware-efficient encoding, and picks the next choice for a guest who can’t play the first one. With several viewers, each outgoing connection uses upload capacity. Try 720p60 or 720p30 if the stream stutters.

If voices or chat messages lag during a share, restart it with **360p · For slow internet**. This caps shared video at 320 kbit/s. Camera and audio use additional bandwidth. Open **? → Connection details** to see the network delay to each person. The full delay between speaking and hearing a voice is a little higher.

- **OBS Virtual Camera** works with the regular browser broadcast. Start the virtual camera, click **Show audio sources and cameras** in Tsuki and select the camera. Choose a separate audio input for the scene.
- **OBS over WHIP** requires a self-hosted MediaMTX relay. Select WHIP in OBS, paste the server address from Tsuki and leave the bearer token empty. Under Output, select the H.264 encoder for your graphics card: NVENC for NVIDIA, AMD for AMD, QSV or QuickSync for Intel. If none is available, choose x264 to encode on the CPU. Start streaming in OBS and select **Show stream in room**. The address stays the same for this host browser. MediaMTX distributes the encoded stream to viewers over WHEP.

## Self-hosting

Use Node.js 24 and run `npm ci --omit=dev && npm start`, or use Docker.

```sh
docker build -t tsuki-cinema .
docker run --rm -p 127.0.0.1:8374:8374 tsuki-cinema
```

Open [localhost](http://127.0.0.1:8374/) for testing. For remote access, serve the site at the root of a domain through an HTTPS reverse proxy with WebSocket support. The application and its signaling endpoint at `/signal` use the same port. A minimal Caddy configuration follows.

```caddy
cinema.example.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:8374
}
```

Restrict access at the proxy if the site is private. Anyone who can access the site can create rooms.

### macOS server

With Docker Desktop running, [the installer](deploy/macos/install.sh) runs Tsuki and MediaMTX in containers and installs the TURN relay as a login agent. Substitute your router's public IPv4 address and the Mac's LAN address. Pull updates and rerun the installer to upgrade.

```sh
PUBLIC_IP=203.0.113.7 LAN_IP=192.168.50.10 deploy/macos/install.sh
```

Proxy HTTPS to port 8374 on the Mac. Forward TCP and UDP port 3478 and UDP ports 49160–49200 for TURN. Forward UDP port 8189 for MediaMTX. The TURN secret lives in `~/.config/tsuki/turn-secret`.

### Optional TURN relay

For a separate coturn installation, set `TURN_URL` (for example `turn:turn.example.com:3478`) and the shared `TURN_SECRET` in the server environment. Keep the secret out of source control. Restrict site access before enabling TURN because visitors receive six-hour credentials. Set `TURN_ONLY=1` to route media through the relay and plan for the extra bandwidth.

### YouTube search

Search in the room is optional and needs a [YouTube Data API](https://developers.google.com/youtube/v3) key. On the macOS server, save the key in `~/.config/tsuki/youtube-key` and rerun the installer. Elsewhere, set `YOUTUBE_KEY` in the server environment. The key stays on the server. Google allows 100 searches a day by default, and the server reuses answers for 24 hours. Without a key, paste links as before.

## Privacy and connections

The invitation key is in the URL fragment. Keep the link private. The host can remove a participant, but someone who still has the link can reload and rejoin. Use **Invite → Change the link** to invalidate the old invitation. The host can also set a room password there. New arrivals must enter it, and people already in the room stay.

Live rooms use the signaling service on the same origin. WebRTC may use third-party STUN or TURN infrastructure. Direct connections can expose IP addresses to other participants. Embedded players contact their providers. Tsuki does not record calls or store chat history. If Safari cannot connect on a local network, try granting microphone access.

## Development

```sh
npm ci
npx playwright install chromium webkit
npm test
npm start
```

Run browser checks in a second terminal. See [the workflow](.github/workflows/test.yml) for the sample WebM, TURN and MediaMTX setup.

```sh
npm run test:rtc
node tests/ui.cjs
WEBKIT=1 node tests/ui.cjs
node tests/guide.cjs
node tests/group.cjs
node tests/broadcast.cjs
node tests/cast.cjs
node tests/platform.cjs
node tests/pip.cjs
node tests/latency.cjs
node tests/chat.cjs
node tests/ending.cjs
node tests/effects.cjs
MOVIE=/tmp/movie.webm node tests/room-controls.cjs
MOVIE=/tmp/movie.webm node tests/play.cjs
MOVIE=/tmp/movie.webm node tests/together.cjs
MOVIE=/tmp/movie.webm node tests/layout.cjs
MOVIE=/tmp/movie.webm node tests/access.cjs
MOVIE=/tmp/movie.webm node tests/views.cjs
MOVIE=/tmp/movie.webm node tests/board.cjs
MOVIE=/tmp/movie.webm node tests/sync.cjs
MOVIE=/tmp/movie.webm node tests/extension.cjs
```

Run `node tests/network.cjs` to measure synthetic microphone tones and chat delivery between two browser pages on one machine. On Linux with unprivileged user namespaces and iproute2, run `RATE=650kbit bash tests/network.sh` to simulate a sudden bandwidth drop and repeat with `QUALITY=360-15`. The test uses an isolated loopback network with an 18 ms one-way delay. A null sample means the tone or message was not observed.

Live provider tests need internet access. Run `node tests/youtube.cjs`, `node tests/quality.cjs` and `node tests/embeds.cjs` (Google Chrome required for the last one). The OBS test in `tests/studio.cjs` needs FFmpeg, MediaMTX and a server started with `MEDIA_URL`. The synthetic motion test in `tests/motion.cjs` also accepts `HEIGHT=720`.

After changing the extension, run `python3 scripts/extension.py` to rebuild the download before running `npm test`. The PeerJS browser bundle and [license](vendor/peerjs.LICENSE) are in `vendor/`.

## License

Tsuki is open source under the [Apache License 2.0](LICENSE). You may use, change and share it, also commercially. If you distribute it or something built from it, you must keep the copyright notices and include the [NOTICE](NOTICE) file, which credits this project and links to it.
