# Zen Find Bar

Turns Firefox's full-width find toolbar into one compact row floating over the page, styled like Arc.

- **One row:** search field, match count (`1/28`), previous, next, close.
- **No match:** it shows `NOT FOUND` and hides the arrows.
- **Matches your menus:** neutral frosted background, faint outline, 10px corners, 13px text and a soft
  hover, in light or dark mode.
- **One bar per pane:** it floats at the top right of the pane being searched, so each split pane keeps
  its own.
- **A 220ms drop** when opening and closing, off if your system asks for reduced motion.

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

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-findbar`.

Manual install: close Zen, copy this folder to `<profile>\chrome\sine-mods\zen-findbar`, back up
`mods.json`, add an entry under `"zen-findbar"` (the contents of `theme.json` plus `"enabled": true` and
`"no-updates": true`), then start Zen.

Do not enable it together with another find bar mod.

## Changes

**0.1.3**, checked against the Zen 1.28b sources: the bar opens below Zen's new pane toolbar (split view,
localhost pages) instead of covering it. The arrow and close icons are now files, so they show on a clean profile. Only loading and
the icons were checked in a headless Zen 1.28b.

## Tested

Headless, in a throwaway profile on Zen 1.24.3b. Not tested: light theme, split view, narrow panes,
keyboard use and the animation as it plays.

## Maintain

The look is in `chrome.css`; the count is in `findbar.uc.js`. They rely on Firefox's find bar internals,
Zen's find bar class names and on the pane being a CSS grid, so check it after a Zen update.

## Credit

Based on [Better Find Bar](https://github.com/RobotoSkunk/ff-better-findbar) by RobotoSkunk (MIT, see
`LICENSE`), rewritten for Zen only.
