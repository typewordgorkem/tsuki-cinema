# Room review · baseline f30a955

| Priority | How to reproduce | Impact | Change and regression check |
|---|---|---|---|
| High | Join a playing room and open a different link | A guest interrupts everyone | Bind one proposal to the current title and sender. Check rejection and expired grants in play and group tests. |
| High | Add a second video and switch source | The list disappears and guests cannot contribute | Keep an ordered list on the host and send snapshots on edits and joins. |
| High | Stop a screen share during a movie | The room loses its position and captions | Keep a paused checkpoint and restore it on stop or departure. |
| High | Lose the media route while chat works | Audio can stay silent | Retry ICE independently of the invitation channel. |
| High | Open Pages with an invitation fragment | The static client can attempt a real connection | Ship a standalone preview and test its network requests. |
| Medium | Open chat while watching | Messages cover the movie | Give chat its own column and let the viewer move cameras. |
| Medium | Turn a phone sideways | Help and invitations disappear | Keep controls reachable and test at landscape widths. |
| Medium | Pair the extension after a layout change | Recognition depends on unrelated selectors | Identify live rooms explicitly and exclude the preview. |
| Medium | Push an edit to main | Pages can publish before browser checks finish | Require both browser jobs for the same revision. |

## Bandwidth check

Two local Chromium pages shared a synthetic high-motion screen. After warmup, an isolated namespace limited loopback to 650 kbit/s with 18 ms of one-way delay. Both runs requested 1080p60. Values are the longest observed delays in each 22-sample run. Missing samples are excluded from the maxima.

| Run | Voice | Messages | Missing voice / messages |
|---|---:|---:|---:|
| Before earlier backoff | 4503 ms | 3512 ms | 5 / 2 |
| With earlier backoff | 479 ms | 357 ms | 0 / 0 |

The sender reduced picture quality to protect speech. The second run reported 180p at 7 FPS after congestion. This synthetic check does not predict a particular internet route. Run `RATE=650kbit CHECK_UI=1 bash tests/network.sh` to repeat it.

## Theme, sound and sharing follow-up

| Reproduction | Impact | Check |
|---|---|---|
| Toggle the theme on a phone or on Pages | The room kept the night scene and the preview lacked the day asset | Load and decode both images in the built demo and verify the selected scene at six phone sizes. |
| Open the room in full screen and turn on cameras | Small screens could hide cameras or clip the toolbar | Check both cameras, chat and controls in two and five-seat sessions, including 320×568 and 568×320. |
| Lower a guest’s voice, then turn up the shared file | Audio controls were tied to visible camera tiles. The M shortcut skipped remote files | Check both browsers’ levels and mute state for a shared file and a direct video. |
| Simulate a browser that ignores volume changes | Sliders could move without changing sound | Verify separate Web Audio gain nodes for received tracks, and device volume guidance for direct videos. |
| Close a guest tab without pressing Leave | Their tile and audio control could remain visible | Close a guest page and verify the room releases its seat. |
| Cancel capture while checking hardware support or deny the second audio source | Capture could continue without an active share | Check released tracks, reused device permissions and automatic format selection with synthetic capability reports. |

## Interruptions and full screen follow-up

| Reproduction | Impact | Check |
|---|---|---|
| Cut a guest’s network for nine seconds | The guest never dialed the room again and later saw a ghost of the old seat | `recover.cjs` drops signaling and media, then checks one tile per person. |
| Reload the only guest during a share | The host’s share ended | Check that the picture returns on the guest and the host keeps sharing. |
| Share a second window as a guest | Everyone saw black | Check the new picture size and the frame-rate limit on the host. |
| Reload the host by accident | The room closed without a warning | Check for the browser’s confirmation. |
| Set a person to 20% and a shared film to 150%, then reload | Levels were lost and films stopped at 100% | Check the gain node and the element volume before and after the reload. |
| Leave the mouse still in full screen | The toolbar stayed over the film and a click left Space bound to a button | Check the resting layout, how it wakes, and that keyboard focus keeps it visible. |
| Start a film on an upright phone with cameras on | Cameras disappeared | Check that the camera is reachable at 390×844. |
| Play a local file, then receive two shares from a guest | The second share stayed black in Chrome | Check the received picture after a file, a share and a second share. |
| Ask for a share while the host has a dialog open | The request could not be clicked and expired | Accept the request from inside the open dialog. |
| Fill the room with five cameras on | The fifth camera was cut off | Check that every tile is reachable at 1280×720, 390×844 and 844×390. |

## Simpler controls follow-up

| Reproduction | Impact | Check |
|---|---|---|
| Open a room for the first time | Nine toolbar icons had no names, and the guide repeated buttons already on the page | `guide.cjs` checks that the welcome screen offers the next step: invite first, then pick a film. |
| Join with the microphone on | It took a separate step after joining | Choose it in the profile dialog and check that it stays off until Join. |
| Reload as a guest with devices on | Microphone, camera and chat disappeared without a word | Check that both devices return and the empty chat explains itself. |
| Remove a guest in full screen | The browser’s confirmation closed full screen | Cancel, then confirm, and check that full screen stays on. |
| Use the player’s own full-screen button | Cameras stayed behind | Request full screen on the video and check that the room takes over. |

The congestion guard now waits for three late answers in a row instead of one. In two runs at 650 kbit/s the longest voice delay was 584 and 600 ms, against 487 to 602 ms in three runs without the change.

These are browser sessions with generated media. They do not certify a physical phone, a particular graphics card or an internet path.
