// Self-check for when media may be routed through Web Audio. Run: node test.mjs
import assert from "node:assert";
globalThis.JSWindowActorChild = class {};
const { canRoute } = await import("./VolumeChild.sys.mjs");
const page = "https://site.example";
const media = (currentSrc, extra = {}) => ({ currentSrc, crossOrigin: null, mediaKeys: null, srcObject: null, played: ranges([0, 5]), ...extra });
function ranges(...r) {
  return { length: r.length, start: i => r[i][0], end: i => r[i][1] };
}
assert(canRoute(media("blob:https://site.example/1"), page), "streaming players use blob addresses");
assert(canRoute(media("https://site.example/a.mp4"), page));
assert(canRoute(media("https://cdn.other/a.mp4", { crossOrigin: "anonymous" }), page));
assert(!canRoute(media("https://cdn.other/a.mp4"), page), "another site without CORS would go silent");
assert(canRoute(media("blob:https://site.example/1", { mediaKeys: {}, played: ranges() }), page), "protected media with its keys attached");
assert(!canRoute(media("blob:https://site.example/1", { played: ranges() }), page), "streaming player that may still get keys");
assert(!canRoute(media("blob:https://site.example/1", { played: ranges([3, 3]) }), page), "has not advanced yet");
assert(!canRoute(media("", { srcObject: {} }), page), "live streams");
assert(!canRoute(media(""), page));
console.log("ok");

const { clean, nextAutoGain, gainOf, MAX_BOOST, MAX_CUT } = await import("./rules.sys.mjs");
assert.strictEqual(clean({ db: 99 }).db, 32);
assert.strictEqual(clean({ db: "-99" }).db, -32);
assert(Math.abs(gainOf(6) - 1.995) < 0.01);
// Every slider step gives exactly its dB: amplitude gain = 10^(dB/20).
assert.strictEqual(gainOf(0), 1);
assert(Math.abs(gainOf(20) - 10) < 1e-12 && Math.abs(gainOf(-20) - 0.1) < 1e-12);
for (let db = -32; db <= 32; db++) assert(Math.abs(20 * Math.log10(gainOf(db)) - db) < 1e-9, `step ${db} dB`);
// normalising: quiet rises slowly, loud falls fast, silence holds, no boost into clipping, limits kept
assert.strictEqual(nextAutoGain(0, -30, -20), 0.15);
assert.strictEqual(nextAutoGain(0, -4, -1), -1.5);
assert.strictEqual(nextAutoGain(5, -Infinity, -Infinity), 5);
assert.strictEqual(nextAutoGain(0, -30, -1), 0);
let g = 0; for (let i = 0; i < 500; i++) g = nextAutoGain(g, -50, -45); assert.strictEqual(g, MAX_BOOST);
for (let i = 0; i < 500; i++) g = nextAutoGain(g, 10, 10); assert.strictEqual(g, MAX_CUT);
console.log("rules ok");
