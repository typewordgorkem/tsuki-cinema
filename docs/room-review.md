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
