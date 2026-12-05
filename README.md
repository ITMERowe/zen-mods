# Zen mods

Mods for Zen Browser, loaded with [Sine](https://github.com/CosmoCreeper/Sine). Written for and checked on
Zen 1.24.3b on Windows; each mod's README says what was and was not tested.

| Mod | Version | What it does | Licence and credit |
|---|---|---|---|
| [Zen Split Controls](zen-split-controls) | 0.2.2 | Split view menu and a control bar on every pane | MIT, see THIRD_PARTY.md |
| [Zen Center Bar](zen-center-bar) | 0.3.0 | Arc-like address bar: floating in the middle, short name in the toolbar | MIT |
| [Zen Tab Menu](zen-right-click) | 0.2.0 | Compact, Arc-style right-click menus | MIT |
| [Zen Volume Control](zen-volume-control) | 0.4.1 | Per-tab volume in dB, mute, mono, normalize | ISC; based on Volume Control by Dustin Fechner and Chaython Meredith |
| [Zen Auto Archive](zen-auto-archive) | 0.3.0 | Archives tabs idle for 8 hours and resets idle pinned tabs, in all spaces, on start-up and wake | MIT |
| [Zen Color Picker](zen-color-picker) | 1.1.4 | Clearer space theme editor, with per-space gradients | MIT |
| [Zen Logo Menu](zen-logo-menu) | 0.1.0 | Main menu button as the Zen logo, beside the sidebar toggle | MIT |
| [Zen Find Bar](zen-findbar) | 0.1.0 | Single-row find bar | MIT; based on Better Find Bar by RobotoSkunk |
| [Zen SponsorBlock Bonus](zen-sponsorblock-bonus) | 0.8.0 | Restyled SponsorBlock pages, Skip button and YouTube progress bar; needs the SponsorBlock extension | MIT |
| [Zen Miniplayer](zen-media-player) | 0.3.0 | Sidebar player for a video playing with sound | GPL-3.0; from Natsumi by greeeen-dev; icons from Lucide (ISC) |
| [Zen Picture-in-Picture](zen-enhanced-pip) | 0.2.0 | Restyled Picture-in-Picture window | GPL-3.0; from Natsumi by greeeen-dev |
| [Zen Essentials Gradient](zen-essentials-gradient) | 0.1.0 | Colour gradients on Essentials | from Arc 2.0 by YashjitPal, see README |

Each folder is a separate mod with its own README and licence terms; there is no single licence for the
whole repository. To install one in Sine, use its folder link, for example
`https://github.com/ITMERowe/zen-mods/tree/main/zen-findbar`.

Mods with scripts run with browser privileges and need Sine to allow unsafe JavaScript. Several rely on
private Zen and Firefox internals, so a Zen update can break parts of them.

## Together

- Zen Split Controls shows a volume button on each pane when Zen Volume Control is installed.
- With Zen Center Bar, a split pane's address opens in the middle of the window.
