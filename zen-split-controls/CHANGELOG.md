# Changelog

## Unreleased
- Pane bars follow pinning and unpinning of extensions immediately, and skip hidden toolbar buttons.
- Each pane bar blends with its own page's top colour, with light or dark text for contrast (method from kkugot/blended-addressbar).
- Picture-in-Picture button on the toolbar and on every split pane (it pops out that pane's video). Firefox's floating button over videos is turned off while the mod is on.
- The address is shown without "www."; the focused field still holds the full URL.
- The address pill is only as wide as its text, and grows with the full URL while you edit it.
- The pill border shows only while the field or its button has focus.
- Even spacing between the copy-link icon, the address and the site-controls icon.
- Wider spacing between the extension icons and the remove button.
- The focused address shows one soft box around it and the site-controls button, with no second ring.

## 0.1.0 - 2026-11-20
- Toolbar "Split view" menu: Add Right / Left / Top / Bottom Split via Zen's `createEmptySplit`; greyed on empty tabs.
- Control bar on every split pane: back, forward, reload, address field, copy link, site controls, pinned extensions, remove from split.
- Hides Zen's own split overlay, top address bar, back/forward/reload, pinned extensions and loading pill while a split is active.
- Per-pane loading line; page content sits below the bar.
- Picking a page that is already open reuses that tab; pinned tabs are split as a regular copy (and the copy is dropped if the pick is cancelled).
- Pane buttons are keyboard-operable and have accessible names; `javascript:` is refused in the pane address field.
- Menu icons are painted in the menu's real text colour, so they show on dark themes.
- The pane bar and its loading line follow each space's light/dark scheme, so they stay readable in light-themed spaces.
