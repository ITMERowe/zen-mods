// Self-check for the pure colour helpers. Run: node test.js
const assert = require("node:assert");

import("./colors.sys.mjs").then(c => {
  assert.deepStrictEqual(c.hexToRgb("#2a1a8a"), [42, 26, 138]);
  assert.deepStrictEqual(c.hexToRgb("fff"), [255, 255, 255]);
  assert.strictEqual(c.hexToRgb("#12345"), null, "5 digits is not a colour");
  assert.strictEqual(c.hexToRgb("zzzzzz"), null);
  assert.strictEqual(c.rgbToHex([42, 26, 138]), "#2a1a8a");
  assert.strictEqual(c.rgbToHex([300, -4, 15.6]), "#ff0010", "clamped and rounded");

  for (const rgb of [[42, 26, 138], [255, 0, 0], [0, 0, 0], [255, 255, 255], [18, 200, 90]]) {
    assert.deepStrictEqual(c.hslToRgb(c.rgbToHsl(rgb)).map((v, i) => Math.abs(v - rgb[i]) <= 3), [true, true, true], `hsl ${rgb}`);
    assert.deepStrictEqual(c.hsvToRgb(c.rgbToHsv(rgb)).map((v, i) => Math.abs(v - rgb[i]) <= 3), [true, true, true], `hsv ${rgb}`);
  }
  assert.deepStrictEqual(c.rgbToHsl([255, 0, 0]), [0, 100, 50]);
  assert.deepStrictEqual(c.hsvToRgb([120, 100, 100]), [0, 255, 0]);

  assert.strictEqual(c.toPct(0.5, 0.2, 0.8), 50);
  assert.strictEqual(c.fromPct(150, 0.2, 0.8), 0.8, "clamped to max");

  assert.strictEqual(c.gradientCss({ type: "linear", angle: 45, stops: ["#f00", "#0000ff"] }),
    "linear-gradient(45deg, #ff0000 0%, #0000ff 100%)");
  assert.strictEqual(c.gradientCss({ type: "radial", stops: ["#000", "#888", "#fff"] }), // old radial prefs draw as linear
    "linear-gradient(0deg, #000000 0%, #888888 50%, #ffffff 100%)");
  assert.strictEqual(c.gradientCss({ type: "linear", stops: ["#f00", "nope"] }), null, "needs 2 valid stops");
  assert.strictEqual(c.gradientCss(null), null);
  assert.strictEqual(c.gradientCss({ angle: 90, stops: [{ c: "#fff", p: 80 }, { c: "#000", p: 10 }] }),
    "linear-gradient(90deg, #000000 10%, #ffffff 80%)", "positioned stops, sorted");
  assert.deepStrictEqual(c.normStops(["#f00", { c: "#00f", p: 140 }, { c: "nope", p: 5 }]),
    [{ c: "#ff0000", p: 0 }, { c: "#0000ff", p: 100 }], "old strings spread, location clamped, bad dropped");
  assert.strictEqual(c.colorAt([{ c: "#000000", p: 0 }, { c: "#ffffff", p: 100 }], 50), "#808080");
  assert.strictEqual(c.colorAt([{ c: "#ff0000", p: 20 }, { c: "#0000ff", p: 60 }], 10), "#ff0000", "before first stop");
  assert.strictEqual(c.colorAt([], 50), "#ffffff");
  assert.strictEqual(c.gradientCss({ angle: 0, stops: ["#ff0000", "#0000ff"] }, 0.5),
    "linear-gradient(0deg, rgba(255, 0, 0, 0.5) 0%, rgba(0, 0, 255, 0.5) 100%)", "opacity fades the gradient");
  assert.strictEqual(c.opacityToPct(0.7, 0, 1), 100, "Zen's 70 % is the new 100 %");
  assert.strictEqual(c.opacityToPct(0.9, 0, 1), 100, "above the cap reads as 100 %");
  assert.strictEqual(c.opacityToPct(0.35, 0, 1), 50);
  assert(Math.abs(c.pctToOpacity(100, 0.2, 1) - 0.76) < 1e-9, "100 % -> 70 % of 0.2..1");
  assert(Math.abs(c.realOpacity(c.pctToOpacity(100, 0.2, 1), 0.2, 1) - 0.7) < 1e-9, "slider 100 % is really 70 %");
  assert.strictEqual(c.angleFromPoint(0, -10), 0, "up");
  assert.strictEqual(c.angleFromPoint(10, 0), 90, "right");
  assert.strictEqual(c.angleFromPoint(0, 10), 180, "down");
  assert.strictEqual(c.angleFromPoint(-10, 0), 270, "left");
  assert.strictEqual(c.angleFromPoint(10, -9, 15), 45, "shift snaps to 15°");
  assert.strictEqual(c.angleFromPoint(-1, -100, 15), 0, "359.4 snaps round to 0, not 360");
  console.log("ok");
});
