# Changelog

## 0.3.7 - 2027-01-02
- Zen 1.28: Site controls opens under the pane's button again in the single toolbar layout, and no gap is left for Zen's own pane toolbar.
- Pinned splits that Zen copies from another window or device stay pinned. Adding a pane to a pinned split no longer unpins its tabs or leaves a copy.
- The button icons are files, so they show on a clean profile.

## 0.3.6 - 2026-12-21
- Pinned tabs stay pinned when Zen refuses a split; split Essentials keep their tile style; a double-click on close is safe.

## 0.3.3 - 2026-12-14
- A thin line marks the active pane; Zen's split dots, developer bar and full-screen bars are hidden. YouTube panes use a plain bar.

## 0.3.2 - 2026-12-11

- The pill falls back to the real address and says "Not secure" for http and bad certificates. Reopening Site controls cancels the old timer.

## 0.3.1 - 2026-12-07
- "Flip to Vertical" and "Flip to Horizontal".

## 0.3.0 - 2026-12-07
- While in a split, the Split view menu has Flip (side by side or top and bottom) and Swap Panes.

## 0.2.2 - 2026-12-02
- The unloaded copy of a split Essential keeps its icon in the Essentials grid (it showed an empty square).

## 0.2.1 - 2026-12-01
- The pane volume icon has the same line thickness as the Picture-in-Picture icon.

## 0.2.0 - 2026-12-01
- Splitting a pinned tab or Essential no longer plays it twice: the live tab becomes a normal tab in the split, and an unloaded copy takes its pinned place, in the same spot and with its icon.
- Clicking a pane's address opens Zen's floating address bar for that pane, with suggestions; the pane bar no longer edits the address itself. The top bar no longer flashes while it opens.
- Pane buttons: extensions, volume (with Zen Volume Control), Picture-in-Picture, close, with one even spacing across the bar.
- Picture-in-Picture button on the toolbar and on every split pane. Firefox's floating button over videos is turned off while the mod is on. Its icon matches the line weight and colour of the others.
- The split view button sits after Picture-in-Picture in the toolbar.
- Split tabs in the sidebar look as in Arc: one box, no inner boxes, a thin divider.
- Each pane bar blends with its own page's top colour, with light or dark text for contrast (method from kkugot/blended-addressbar).
- Pane bars follow pinning and unpinning of extensions immediately, and skip hidden toolbar buttons.
- The address pill is only as wide as its text and is shown without "www.".

## 0.1.0 - 2026-11-20
- Toolbar "Split view" menu: Add Right / Left / Top / Bottom Split via Zen's `createEmptySplit`; greyed on empty tabs.
- Control bar on every split pane: back, forward, reload, address field, copy link, site controls, pinned extensions, remove from split.
- Hides Zen's own split overlay, top address bar, back/forward/reload, pinned extensions and loading pill while a split is active.
- Per-pane loading line; page content sits below the bar.
- Picking a page that is already open reuses that tab; pinned tabs are split as a regular copy (and the copy is dropped if the pick is cancelled).
- Pane buttons are keyboard-operable and have accessible names; `javascript:` is refused in the pane address field.
- Menu icons are painted in the menu's real text colour, so they show on dark themes.
- The pane bar and its loading line follow each space's light/dark scheme, so they stay readable in light-themed spaces.
