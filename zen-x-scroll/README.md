# Zen X Scroll

**X's TikTok-style video feed, on desktop.** Full-screen any video on x.com and it opens in X's
full-screen video feed: scroll down for the next video, close to land right back where you were.

- 🎬 **One click in:** the video grows out of the timeline into the feed while the page dims.
- ⏱️ **No lost second:** the video carries on from where it was, both ways.
- 🧹 **Just the video:** the likes / replies / views column is hidden, so the video is bigger.
- ↩️ **Back where you were:** close (X's button, Back or Esc) and the video shrinks back into its post.

Based on [x-scroll-mode](https://github.com/maiki74/x-scroll-mode) by maiki74 (MIT, see `LICENSE`).
Also at [ITMERowe/x-scroll](https://github.com/ITMERowe/x-scroll), with a userscript for other browsers: this
folder is a copy. `x-scroll.user.js` is all of it; the mod runs that file in x.com pages.

X's mobile app has a full-screen video feed where you scroll down to the next video. X's website has the
same feed, but no way to open it from a timeline on desktop. This mod opens it.

- On x.com, put any video in a post in full screen: instead, that video opens in the feed, which fills
  the window. The video grows out of the timeline into the feed while the page dims, and lands on the feed's video, which carries
  on from where it was playing.
- In the feed, X's own controls work: scroll, its up/down arrows, the arrow keys, j / k or Page Up / Down
  move between videos, Space pauses. The likes / replies / reposts / views / bookmarks / share column
  beside the video is hidden.
- Closing the feed (X's close button, Back or Esc) returns you to where you were in the timeline;
  the video shrinks back into its post. With reduced motion turned on in the system, it only fades.

It runs only on x.com and twitter.com, changes only the page's address and look, and sends nothing anywhere. It relies on
X's internal names, so an X update can break it.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-x-scroll`.

Manual install: with Zen closed, copy
this folder into `<profile>\chrome\sine-mods\`, back up `mods.json`, add an entry under the folder name
(the contents of `theme.json` plus `"enabled": true` and `"no-updates": true`), then start Zen.
