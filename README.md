# Zen mods

Mods for [Zen Browser](https://zen-browser.app), loaded with [Sine](https://github.com/CosmoCreeper/Sine).
Written for Zen on Windows; last checked against Zen 1.28b. Each mod's README says what was and was not tested.

## Mods

### Tabs and spaces

| Mod | Version | What it does | Licence and credit |
|---|---|---|---|
| [Zen Auto Archive](zen-auto-archive) | 0.5.0 | Archives tabs left unused for more than 12 hours, split views included, in every space, checked every minute. Resets idle pinned tabs on start-up and wake | MIT |
| [Zen Split Controls](zen-split-controls) | 0.3.7 | Split view menu and a control bar on every pane | MIT, see THIRD_PARTY.md |
| [Zen Tab Menu](zen-right-click) | 0.2.4 | Compact, Arc-style right-click menus | MIT |

### Toolbar and sidebar

| Mod | Version | What it does | Licence and credit |
|---|---|---|---|
| [Zen Center Bar](zen-center-bar) | 0.3.7 | Arc-like address bar: floating in the middle, short name in the toolbar | MIT |
| [Zen Logo Menu](zen-logo-menu) | 0.1.1 | Main menu button as the Zen logo, beside the sidebar toggle | MIT |
| [Zen Find Bar](zen-findbar) | 0.1.3 | Single-row find bar | MIT; based on Better Find Bar by RobotoSkunk |

### Look

| Mod | Version | What it does | Licence and credit |
|---|---|---|---|
| [Zen Color Picker](zen-color-picker) | 1.1.6 | Clearer space theme editor, with per-space gradients | MIT |
| [Zen Essentials Gradient](zen-essentials-gradient) | 0.1.2 | Colour gradients on Essentials, with a dark overlay on the selected tile so light icons stay visible | From Arc 2.0 by YashjitPal, see README |

### Media

| Mod | Version | What it does | Licence and credit |
|---|---|---|---|
| [Zen Miniplayer](zen-media-player) | 0.4.5 | Sidebar player for a video playing with sound, always dark; hides while paused and moves up while the downloads/library stack is open | GPL-3.0; from Natsumi by greeeen-dev; icons from Lucide (ISC) |
| [Zen Picture-in-Picture](zen-enhanced-pip) | 0.3.5 | Restyled, always-dark Picture-in-Picture window, without the speed and captions buttons | GPL-3.0; from Natsumi by greeeen-dev |
| [Zen Volume Control](zen-volume-control) | 0.5.0 | Per-tab volume in dB, boost, mute, mono, normalize; the button shows the level and active switches | ISC; based on Volume Control by Dustin Fechner and Chaython Meredith |
| [Zen X Scroll](zen-x-scroll) | 0.2.4 | Full-screening a video on X opens X's TikTok-style video feed, with a smooth transition both ways. Also a userscript: [ITMERowe/x-scroll](https://github.com/ITMERowe/x-scroll) | MIT; based on x-scroll-mode by maiki74 |
| [Zen Shorts Scroll](zen-shorts-scroll) | 0.1.0 | On/off button that moves to the next YouTube Short when one finishes | MIT |
| [Zen SponsorBlock Bonus](zen-sponsorblock-bonus) | 0.9.1 | Restyled SponsorBlock pages with a live YouTube preview, Skip button in the category colour, and YouTube progress bar; needs the SponsorBlock extension | MIT |

## Install

1. Install [Sine](https://github.com/CosmoCreeper/Sine) in Zen.
2. For mods with scripts (most of them), allow unsafe JavaScript in Sine's settings.
3. In Sine, add a mod by its folder link, for example
   `https://github.com/ITMERowe/zen-mods/tree/main/zen-findbar`.

Each mod's README also explains a manual install.

## Good to know

- **Licences:** each folder is a separate mod with its own README and licence terms. There is no single
  licence for the whole repository.
- **Privileges:** mods with scripts run with browser privileges.
- **Zen updates:** several mods rely on private Zen and Firefox internals, so a Zen update can break parts
  of them.

## Together

- Zen Split Controls shows a volume button on each pane when Zen Volume Control is installed.
- With Zen Center Bar, a split pane's address opens in the middle of the window.
