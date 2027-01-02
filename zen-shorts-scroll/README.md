# Zen Shorts Scroll

An **Auto** button on YouTube Shorts, above Like. When it is on, the next Short starts as soon as the current
one ends.

- **Works in the background:** it keeps going while the Shorts tab is behind another tab, playing in
  picture-in-picture, or its window is minimised or covered. There it jumps instead of gliding.
- **Waits for you:** while the comments or description are open, or you are typing, the Short loops as usual.
  It moves on the next time it ends after you finish.
- **Remembers:** on or off is kept for all Shorts and tabs. It is stored in youtube.com's site data, so clearing
  that data turns it off, and each container has its own.

Comments left open, or the cursor left in a text box, hold it in the background too.

It starts off. It runs only on www.youtube.com and sends nothing anywhere. It relies on YouTube's internal names, so a
YouTube update can break it.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-shorts-scroll`.

Manual install: with Zen closed, copy
this folder into `<profile>\chrome\sine-mods\`, back up `mods.json`, add an entry under the folder name
(the contents of `theme.json` plus `"enabled": true` and `"no-updates": true`), then start Zen.

## Status

`node test.js` checks the loop detection. The same code, run as a page script on live YouTube in a Chromium browser
(signed out, dark theme), moved on at the end, and waited while comments were open or the search box was in use.

Zen 1.28b on Windows, real YouTube, signed out: moved on and kept playing many Shorts in a row in a background tab, a
minimised window, a covered window and picture-in-picture.

Not tested: signed in, light theme, narrow windows, writing a real comment, a locked screen.
