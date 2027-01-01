# Zen Color Picker

Replaces the dot grid in Zen's space theme editor with a colour square, hue slider and hex box, and adds
linear gradients per space.

- **Colour square**, hue slider and hex box.
- **Gradients per space:** 2 to 8 stops you drag, and an angle dial, as in Photoshop.
- **Opacity and grain** sliders in an Effects card.
- **A semi-transparent panel** with labelled sections.

Replaces the controls in Zen's space "Edit theme" panel with clear, labelled sections. Zen's dot grid, swatch
row, wavy slider and grain dial are hidden; only the auto / light / dark buttons stay at the top. The
Color square takes the grid's place and looks like it. The whole panel is semi-transparent.

## How to use

1. Right-click a space and choose **Edit theme**.
2. In **Color**, click or drag in the dotted square to pick a colour.
3. Move **Hue**, or type a **Hex** code and press Enter.
4. Open **Effects** (click its title) and set **Opacity** and **Grain**.
5. For a gradient, turn on the **Gradient** switch in the Color card; its angle and stops unfold below.
6. Close the panel. Zen saves the theme.

## Sections

### Color
Sets the space's main colour (Zen's main dot); with no colour yet, one is added. Extra dots added earlier stay, hidden.
- **Square (dotted, with a big ring marker):** left to right is saturation, bottom to top is brightness.
- **Hue:** the colour family.
- **Hex:** `#2a1a8a`, `2a1a8a` or 3 digits, then Enter. An invalid code is put back.


## Effects (collapsible card, closed by default)

### Opacity
How strongly the colour or gradient shows, 0–100 %. The mod's 100 % is 70 % of Zen's own range, so the
space never goes fully solid. The gradient fades the same way: at 100 % it is drawn at 70 %.

### Grain
The noise texture over the colour, 0–100 %. Zen's grain style is kept.

### Gradient (switch inside the Color card)
- **Switch:** paint the space with this gradient instead of the dot colours. Turning it on with no stops
  starts with a lighter and a darker shade of the Color section's colour.
- The gradient is always linear (colours change along a line).
- **Angle:** a round dial like Photoshop's. Drag the needle (hold Shift to snap to 15°) or type degrees in
  the box. 0° points up; angles go clockwise.
- **Gradient bar and stops** (like Photoshop's gradient editor): the bar shows the gradient; the markers
  under it are its stops (2–8).
  - Click under the bar to add a stop there, in the colour the gradient already has at that spot.
  - Drag a marker left or right to move it. Drag it down off the bar and let go to remove it.
  - Click a marker to select it. The Color square, Hue and Hex above then colour that stop (the card title
    shows which, e.g. "Color · stop 2"). With the gradient off they colour the space as before.
- A gradient keeps at least two stops.
- Gradients saved by older versions keep their colours, spread evenly.

## How it works

- Color, Opacity and Grain write to the space's own `theme` through `gZenThemePicker`, so Zen saves and
  syncs them like any theme.
- The gradient is not part of Zen's theme. They are kept per space in the pref
  `zen-color-picker.spaces` (JSON keyed by space id). Remove the mod or clear that pref to go back.
- The gradient replaces what `gZenThemePicker.getGradient` returns for that space.

## Limits
- With several windows open, a space other than the one being edited or shown may briefly use the wrong
  gradient until it is shown.
- Gradients do not sync to other devices.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-color-picker`.

## Changes

**1.1.6**, checked against the Zen 1.28b sources:
- Grain works again on a space whose texture is set to "none".
- No script error in private and blank windows, which have no theme panel.
- The panel background uses Zen's current colour variable, and unused styles are gone.

Not yet tried in a running Zen 1.28.

## Test

```
node test.js
```

MIT licence.
