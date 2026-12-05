# Zen SponsorBlock Bonus

**SponsorBlock, polished.** A cleaner settings page with a live YouTube preview, a real colour picker, a
YouTube-style Skip button, and sponsor segments that line up with the video's own chapters. Needs the
[SponsorBlock](https://sponsor.ajay.app) extension.

- 🖥️ **A redesigned settings page:** sidebar tabs, category cards, and a live preview of the seek bar
  and Skip button as you change things.
- 🎨 **A proper colour picker** for each category: square, hue, hex, SponsorBlock's colours, Undo.
- ⏭️ **One YouTube-style Skip button** at the bottom right of the video.
- 🔴 **The progress ball takes the segment's colour** while you are inside a segment.
- 📖 **Sponsor chapters win:** when the video has its own sponsor chapter, the skip lands at its end.

## Settings page

SponsorBlock's settings page in its original greys and red: a **sidebar** for the five tabs, a title on each
tab, categories as equal **cards** in one or two columns (Chapter, which has no colours, last at full width),
and other settings as rows (label left, control right, description under it) in cards; Interface and Keyboard
shortcuts use two columns.
A category's description shows when you hover its name (or tab to its controls). Beside the categories, a
**YouTube preview** shows the seek bar and Skip button with your colours and skip choices, as you change them.
**Red means on:** enabled categories, switches and the current tab; disabled categories are dimmed, and
buttons that clear or reset data are outlined in red. Switches and colour circles are named for screen readers.
SponsorBlock's help page and permission request page get the same greys and cards.

**Colour picker:** click a colour circle for a colour square, hue slider, hex code box, one-click
SponsorBlock colours, and Undo. Click the left half of the preview to return to the starting colour.
Escape undoes and closes; clicking outside keeps the colour. Arrow keys move in the square (Shift for
bigger steps). It writes into SponsorBlock's own colour field, so saving works as before.

The picker is `color-picker.uc.js` plus `picker-frame.js`, so Sine must allow unsafe JavaScript. The
frame script runs with browser privileges, only on SponsorBlock's own settings page.

Apart from the picker, it changes looks and layout only.

## Toolbar popup

The same greys and red, in compact rows: a one-line header with refresh in the corner, the skipping switch
beside an Options button, a full-width submit button, "Your Work" figures and plain links. It also applies
to the same panel when SponsorBlock shows it on a video.

## Skip button

SponsorBlock's skip popup becomes one YouTube-style button at the bottom right of the video. On hover,
SponsorBlock's default colour for the category fills it from the left; a custom colour shows green. The label stays
"Skip (Enter)" because CSS cannot edit text. The separate extension in the parent folder also shortens
the label and reads custom colours; you do not need both.

## Progress ball

On the bar, only the segment itself is coloured. The colour is painted inside each piece of YouTube's
bar, so it keeps the bar's thickness when idle, hovered, or when one chapter is enlarged.
SponsorBlock's own marks are hidden (its highlight of a selected segment is hidden with them).

While playback is inside a SponsorBlock segment, YouTube's red progress ball takes that segment's
colour, including your own category colours. `youtube-ball.uc.js` loads `ball-frame.js` into YouTube
pages only; it reads the video position and SponsorBlock's progress-bar marks, nothing else.

## Sponsor chapters

If a video has its own sponsor chapter (titles starting like "Sponsor", "Sponsor break", "Ad read",
"Ad break", "Sponsored by", "A word from our sponsor" or "Paid promotion") that shares at least half
of a SponsorBlock *sponsor* segment, the chapter wins:

- the green progress-bar mark covers the whole chapter;
- SponsorBlock's skip (button, key or auto skip) lands at the chapter's end.

The Skip popup still appears when SponsorBlock's own segment starts. Sponsor chapters longer than 6
minutes are ignored. Other videos and other categories are unchanged. Nothing is sent to the
SponsorBlock database. A skip is recognised as a jump from inside the segment to its end, so dragging
the playhead that exact way also moves to the chapter's end.

## Unskip and jumping into a segment

The popup SponsorBlock shows after a skip (Unskip / Reskip, English labels) is hidden. Its keyboard
shortcut still works. If you jump into the middle of a sponsor segment and SponsorBlock shows no Skip
button, one in the same style appears and stays until you leave the segment. It is click-only
(no shortcut), covers the sponsor category only, and appears whatever that category's skip setting is.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed
(`sine.allow-unsafe-js`). In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-sponsorblock-bonus`.

Manual install: with Zen closed, copy this folder to
`<profile>\chrome\sine-mods\zen-sponsorblock-bonus`, back up `mods.json`, add an entry under `"zen-sponsorblock-bonus"`
(the contents of `theme.json` plus `"enabled": true` and `"no-updates": true`), then start Zen.

## Maintain

It relies on SponsorBlock's class names and ids (written against version 6.1.7), so an update can leave
parts of the page unstyled. It applies only to a page at `options/options.html` whose body has
SponsorBlock's own class. SponsorBlock's "pride" theme was not tested with it.
