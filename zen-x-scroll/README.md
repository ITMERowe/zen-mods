# Zen X Scroll

Based on [x-scroll-mode](https://github.com/maiki74/x-scroll-mode) by maiki74 (MIT, see `LICENSE`).

X's mobile app has a full-screen video feed where you scroll down to the next video. X's website has the
same feed but keeps it switched off on desktop. This mod switches it on.

- On x.com, a **▶ Scroll mode** button sits at the bottom right. Scroll until a video is in the middle of
  the screen and press it: that video opens in the feed.
- In the feed: scroll, the **▲ ▼** buttons or the up/down arrow keys move between videos. Space or a click
  on the video pauses it. The slider under the arrows sets one volume for every video in the feed.
- Refreshing (F5) inside the feed shows "page doesn't exist": go back and press the button again.

It runs only on x.com and twitter.com, reads X's own page state, and sends nothing anywhere. It relies on
X's internal names, so an X update can break it.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. With Zen closed, copy
this folder into `<profile>\chrome\sine-mods\`, back up `mods.json`, add an entry under the folder name
(the contents of `theme.json` plus `"enabled": true` and `"no-updates": true`), then start Zen.
