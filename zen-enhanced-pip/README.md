# Zen Picture-in-Picture

A restyled Picture-in-Picture window: large controls in the middle, always dark, fewer buttons.

- **Large centre controls:** play and both skip buttons, the same size, in the middle of the video.
- **Always dark**, whatever your system theme, with no boxes behind the controls and rounded corners.
- **Back-to-tab and close** sit larger in the corners.
- **A white progress line** along the bottom.
- **Scroll to move it; hold Ctrl and scroll to resize it.**
- **A LIVE label** on live streams.

The mute, full-screen and minimise buttons and the time are hidden. The buttons shown are the ones Zen
offers for that video.

## Changes from Natsumi

Everything in the list above except moving, resizing and the LIVE label, which come from Natsumi. These
changes are in the last section of `chrome.css`.

## What changed in 0.3.5

Checked against the Zen 1.28b sources. On live streams the play button is full size and centred, with the LIVE label
to its left. Tab no longer stops on the hidden captions panel.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-enhanced-pip`.

Manual install: with Zen closed, copy this folder into `<profile>\chrome\sine-mods\`, back up `mods.json`,
add an entry under the folder name (the contents of `theme.json` plus `"enabled": true` and
`"no-updates": true`), then start Zen.

Do not enable it together with the full Natsumi theme.

## Credit

Ported from [Natsumi Browser](https://github.com/greeeen-dev/natsumi-browser) by Green (@greeeen-dev).
Natsumi is licensed under the GPLv3, so this mod is too (see `LICENSE`). Natsumi does not officially
support Zen.
