# Arc Find Bar

A compact floating find bar for Zen Browser, styled to match Arc Tab Menu. It is based on
[Better Find Bar](https://github.com/RobotoSkunk/ff-better-findbar) by RobotoSkunk (MIT, see
`LICENSE`), rewritten for Zen only.

## What it does

- One row, as in Arc: search field, match count (`1/28`), previous, next, close.
- With no match it shows `NOT FOUND` and hides the arrows.
- Same surface as the right-click menus: neutral frosted background, faint outline, 10px corners,
  13px text and a soft hover, in light or dark mode.
- Floats at the top right of the pane being searched, so each split pane keeps its own bar.
- A 180ms drop when opening and closing, off if the system asks for reduced motion.

**Removed:** Highlight All, Match Case, Match Diacritics, Whole Words and the "reached end of page"
messages. To change those searches, use `findbar.highlightAll`, `findbar.matchdiacritics` and
`findbar.entireword` in `about:config`, or `accessibility.typeaheadfind.casesensitive` for case.

## Settings

| Setting | Preference |
|---|---|
| Place at the bottom | `zfind.bottom` |
| Center it | `zfind.center` |
| Solid background, no blur | `zfind.solid` |

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. Close Zen, copy this folder to
`<profile>\chrome\sine-mods\zen-findbar`, back up `mods.json`, add an entry under `"zen-findbar"`
(the contents of `theme.json` plus `"enabled": true` and `"no-updates": true`), then start Zen.
Do not enable it together with another find bar mod.

## Tested

Headless, in a throwaway profile on Zen 1.24.3b. Not tested: light theme, split view, narrow panes,
keyboard use and the animation as it plays.

## Maintain

The look is in `chrome.css`; the count is in `findbar.uc.js`. They rely on Firefox's find bar internals, Zen's find bar class names and on the pane being a CSS
grid, so check it after a Zen update.
