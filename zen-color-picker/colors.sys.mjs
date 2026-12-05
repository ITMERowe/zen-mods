// Pure colour helpers for Zen Color Picker. No browser APIs, so node can test them (test.js).

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// "#abc", "#aabbcc" or "aabbcc" -> [r, g, b], or null when it is not a hex colour.
export function hexToRgb(hex) {
  let h = String(hex).trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = [...h].map(c => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}

export function rgbToHex([r, g, b]) {
  return "#" + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
}

// h 0-360, s and l 0-100.
export function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (!d) return [0, 0, Math.round(l * 100)];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((h * 60 + 360) % 360), Math.round(s * 100), Math.round(l * 100)];
}

export function hslToRgb([h, s, l]) {
  s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map(n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))));
}

// The square picker: h 0-360, s and v 0-100.
export function hsvToRgb([h, s, v]) {
  s = clamp(s, 0, 100) / 100; v = clamp(v, 0, 100) / 100;
  const k = n => (n + h / 60) % 6;
  return [5, 3, 1].map(n => Math.round(255 * (v - v * s * Math.max(0, Math.min(k(n), 4 - k(n), 1)))));
}

export function rgbToHsv([r, g, b]) {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const [h] = rgbToHsl([r, g, b]);
  return [h, max ? Math.round((d / max) * 100) : 0, Math.round((max / 255) * 100)];
}

// Zen's opacity slider has its own min/max; the mod shows it as 0-100 %.
export const toPct = (v, min, max) => Math.round(((v - min) / (max - min)) * 100);
export const fromPct = (pct, min, max) => min + (clamp(pct, 0, 100) / 100) * (max - min);

// The mod's Opacity slider uses only the lower 70 % of Zen's range: its 100 % is Zen's 70 %.
export const OPACITY_CAP = 0.7;
export const capMax = (min, max) => min + OPACITY_CAP * (max - min);
export const opacityToPct = (v, min, max) => clamp(toPct(v, min, capMax(min, max)), 0, 100);
export const pctToOpacity = (pct, min, max) => fromPct(pct, min, capMax(min, max));
// The true strength (0-1) of a Zen opacity value; at the slider's 100 % this is 0.7.
export const realOpacity = (v, min, max) => clamp((v - min) / (max - min), 0, 1);

// Angle dial: pointer offset from the dial centre (screen y grows down) -> CSS gradient degrees
// (0 = up, clockwise), 0-359. `snap` rounds to that step, e.g. 15 while Shift is held.
export function angleFromPoint(dx, dy, snap = 1) {
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return ((Math.round(deg / snap) * snap) % 360 + 360) % 360;
}

// Stops are { c: "#rrggbb", p: 0-100 } (Photoshop-style location). Older saves are plain "#hex" strings,
// spread evenly. Returns valid stops sorted by location; invalid colours are dropped.
export function normStops(stops) {
  const list = stops ?? [];
  return list
    .map((s, i) => (typeof s === "string" ? { c: s, p: list.length > 1 ? (i / (list.length - 1)) * 100 : 0 } : s))
    .filter(s => s && hexToRgb(s.c))
    .map(s => ({ c: rgbToHex(hexToRgb(s.c)), p: Math.round(clamp(Number(s.p) || 0, 0, 100)) }))
    .sort((a, b) => a.p - b.p);
}

// The colour the gradient shows at location p, for a new stop clicked onto the bar.
export function colorAt(stops, p) {
  const s = normStops(stops);
  if (!s.length) return "#ffffff";
  if (p <= s[0].p) return s[0].c;
  for (let i = 1; i < s.length; i++) {
    if (p <= s[i].p) {
      const t = (p - s[i - 1].p) / (s[i].p - s[i - 1].p || 1);
      const [a, b] = [hexToRgb(s[i - 1].c), hexToRgb(s[i].c)];
      return rgbToHex(a.map((v, n) => v + (b[n] - v) * t));
    }
  }
  return s[s.length - 1].c;
}

// spec: { angle, stops } -> CSS, or null with fewer than 2 valid stops.
// alpha (0-1) is the space's opacity, so the Opacity slider also fades the gradient.
export function gradientCss(spec, alpha = 1) {
  const stops = normStops(spec?.stops);
  if (stops.length < 2) return null;
  const a = Math.round(clamp(alpha, 0, 1) * 100) / 100;
  const color = s => (a === 1 ? s.c : `rgba(${hexToRgb(s.c).join(", ")}, ${a})`);
  return `linear-gradient(${Math.round(Number(spec.angle) || 0)}deg, ${stops.map(s => `${color(s)} ${s.p}%`).join(", ")})`;
}
