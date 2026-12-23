# Room review for 2.7.0

The whole room was tested on 2.6.1 as a first-time host, an invited guest, a phone user, a keyboard user and a hostile visitor, on eight screen sizes, in both languages and both themes. "Test" names the file in `tests/` that keeps a point fixed. Points without one were checked by hand or by the wider room tests.

## Fixed

### Joining and staying together

1. A removed tab cannot rejoin by reloading, and a second tab of the same person takes over the seat instead of using another. Test: `group`, `guide`.
2. A guest who left by mistake had no way back. The last screen now offers to join again. Escape can no longer close it. Test: `guide`.
3. A host reload threw away the film, its position and the queue. They return within ten minutes. Test: `ending`.
4. Changing the room link removed the password, and a second tab could erase it.
5. The password screen could stop asking after the host dropped, and blamed people who had typed nothing. Test: `access`.
6. A password with a space at its end was refused.
7. Two people arriving together could take a sixth seat.
8. One visitor could fill the room's seats or the server's connection slots. Test: `server`.
9. Somebody who drops is announced as disconnected, not as having left. "Can 2" becomes "Can" again once the old seat is gone.
10. If a person drops right after you wrote, the chat says they may have missed it.
11. After a reload, voices could stay silent without a hint. The room asks for one click. Test: `guide`.
12. A second host tab opens a temporary room. It now says so at once.

### Watching

13. A broken link replaced a running film with a black player. Links are tried first, and the film stays. Test: `play`.
14. Two people loading at the same time could freeze the room for 15 seconds. Test: `sync`.
15. The note about waiting for a slow person vanished while the film was still held. It now stays, tells the slow person too, and has a button to go on without them. Test: `sync`.
16. A seek or pause made during such a wait was undone.
17. A slow seek was sent back to the person who made it.
18. A removed or private video stopped the queue. Test: `ending`.
19. YouTube, Vimeo and Twitch could not load again after one failure.
20. Start times, punctuation around pasted links, Twitch clips and Vimeo speed changes were ignored. Test: `core`.
21. A film with a sound format the browser cannot decode played silently. The room explains it.
22. A film or link can be dropped onto the room, and everyone can see and move the position of a shared file. Test: `play`.
23. Subtitles covered most of a phone screen. UTF-16 files, entities and broken line breaks are read now, and captions added by the host reach every guest. Test: `play`.
24. Muting the film while somebody spoke left it quiet for good.

### Voting and the queue

25. The ballot was four pixels tall on a sideways phone, and the vote card covered the film picker.
26. Picking a film during a vote removed your own card. Test: `ending`.
27. The next film could start behind an open picker. Test: `ending`.
28. The same link could be queued twice, and nobody could take back their own.
29. The room says who opened, queued, paused or stopped something. Test: `ending`.

### Interface

30. Toolbar buttons have one size at every width, and labels fit in both languages.
31. The More menu is grouped, has one icon per item, and scrolls when the screen is low.
32. Notices have one place, stay above dialogs, and no longer cover cameras.
33. Grid, row and side views keep every face in an even frame. Four or more cameras on a low laptop screen use two columns. Test: `views`.
34. Upright monitors only offer the views that differ there, and the row on top fills the free height. Test: `views`.
35. You can hide your own picture while others still see you. Test: `views`.
36. The small film window could end up outside the browser window.
37. The size slider moved away from the pointer. Buttons now change the size too.
38. With chat open, faces became slivers. Test: `views`.
39. On phones the emoji box covered the chat, the field was 62 pixels wide when held sideways, and the keyboard hid it.
40. Corners and text sizes in the style sheet follow one short scale.

### Chat, reactions and drawing

41. Chat keeps your place while you read older messages and shows that new ones arrived. Test: `chat`.
42. Reactions work in full screen, and keys 1 to 8 send them.
43. Two people can use the same emote name for different pictures.
44. Drawings belong to the film they were drawn on. Undo removes a whole line. Test: `board`.
45. A mistyped command stays private and explains itself. Test: `commands`.

### Devices, sharing and Tsuki Sync

46. A busy camera or microphone left the lists empty. Test: `guide`.
47. If a new camera fails, the old one stays on.
48. An OBS stream that stops says so within seconds and reconnects. Before, the last frame stood for about 20 seconds.
49. "Smooth motion" gave up frames before sharpness. It now does the opposite.
50. The numbers on the sharing bar follow whoever gets the least.
51. Tsuki Sync ignored the size of ads and previews, so an ad could move the whole room. Test: `extension`.
52. The room notices when the extension was updated or a linked tab closed. Test: `extension`.

### Accessibility

53. The keyboard focus is visible in the light theme and is not lost when a button disappears.
54. A vote is the first thing the keyboard reaches. Before, it took 28 presses.
55. Screen readers announce messages while the chat is closed, and microphone and camera say on or off once.

### Server

56. One broken signaling message could stop the server. Test: `server`.
57. A content security policy limits what the page may load.
58. Error pages no longer show server paths. Test: `server`.

### Found again in the cross-check

Two more passes on the changed code found faults of its own before release. All are fixed.

- A film closed for everyone when the person who had queued it left. Test: `play`.
- A slow link could still take over after something else was chosen.
- A host reload during a screen share lost the film behind it. Test: `play`.
- Five cameras over the film overlapped at some laptop sizes. Test: `views`.
- The row on top covered the film in upright full screen and vanished in narrow windows. Test: `views`.
- An unplugged camera went unnoticed. Test: `guide`.

## Later

| Point                                       | Reason                                                   |
| ------------------------------------------- | -------------------------------------------------------- |
| A list of what was watched tonight          | The queue covers most of it, and it needs its own screen |
| Subtitles added by a guest to a linked film | Needs a rule for whose file wins                         |
| One subtitle delay for the room             | Players differ, so one value fits only some people       |
| Own emotes as flying reactions              | Pictures would have to reach everyone first              |
| Fading pointer strokes                      | Drawing covers the need                                  |
| Names of the people with a linked tab       | The count is shown                                       |
| Players inside another site's frame         | The extension would need access to every site            |
| Larger browser text                         | Sizes are in pixels. Page zoom works                     |
| Notes placed with the keyboard              | Drawing itself needs a pointer                           |
| OBS bitrate and keyframe advice             | Needs a check against a real OBS stream first            |

## Not a bug

- A removed person can return from another browser while they have the link. Set a password or change the link.
- A direct link opens paused, so everyone starts together. The notice says to press play.
- Ten wrong passwords in a minute pause new attempts for everyone, or guessing would be free.
- YouTube asks sites not to cover its player. Tsuki puts cameras on it only in the "Over the video" view. The other views leave it free.

## Not tested

A real iPhone, real cameras, AMD and Intel encoders, and services that need an account.
