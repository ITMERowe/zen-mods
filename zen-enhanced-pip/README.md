# Natsumi Picture-in-Picture

Ported from [Natsumi Browser](https://github.com/greeeen-dev/natsumi-browser) by Green (@greeeen-dev). Natsumi is licensed under the GPLv3,
so this mod is too (see `LICENSE`). Natsumi does not officially support Zen.

A restyled Picture-in-Picture window. Scroll over it to move it; hold Ctrl and scroll to resize it.
Live streams get a LIVE label. The buttons offered are the ones Zen provides for that video.


## Changes from Natsumi

- The controls follow your light or dark theme and have no boxes behind them; the window has rounded corners.
- Play and both skip buttons are large, the same size and in the centre of the video.
- Back-to-tab and close are larger and sit in the corners.
- The progress line is white and stays at the bottom.
- The mute, full-screen and minimise buttons and the time are hidden.

These changes are in the last section of `chrome.css`.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. With Zen closed, copy
this folder into `<profile>\chrome\sine-mods\`, back up `mods.json`, add an entry under the folder name
(the contents of `theme.json` plus `"enabled": true` and `"no-updates": true`), then start Zen.
Do not enable it together with the full Natsumi theme.
