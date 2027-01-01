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

const { clean, stepLevel, gainOf, MAX_BOOST, MAX_CUT } = await import("./rules.sys.mjs");
assert.strictEqual(clean({ db: 99 }).db, 32);
assert.strictEqual(clean({ db: "-99" }).db, -32);
assert(Math.abs(gainOf(6) - 1.995) < 0.01);
// Every slider step gives exactly its dB: amplitude gain = 10^(dB/20).
assert.strictEqual(gainOf(0), 1);
assert(Math.abs(gainOf(20) - 10) < 1e-12 && Math.abs(gainOf(-20) - 0.1) < 1e-12);
for (let db = -32; db <= 32; db++) assert(Math.abs(20 * Math.log10(gainOf(db)) - db) < 1e-9, `step ${db} dB`);
// Normalising. Each step is 0.1 s; run() plays a steady level for some seconds.
const run = (state, blockDb, seconds) => {
  for (let i = 0; i < seconds * 10; i++) state = stepLevel(state, blockDb, 0.1);
  return state;
};
const start = { level: null, db: 0 };
const near = (a, b, by) => assert(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);
assert.deepStrictEqual(stepLevel(start, -Infinity, 0.1), start, "silence before any sound");
// Peaks are not an input any more: -30 dB content is boosted even when its peaks reach 0 dB.
near(run(start, -30, 1).db, 1, 0.01); // slowly up
near(run(start, -30, 60).db, MAX_BOOST, 1.5);
near(run(start, -4, 1).db, -6, 0.01); // quickly down
near(run(start, -4, 60).db, -12, 1.5);
near(run(start, 10, 60).db, MAX_CUT, 1.5);
assert.strictEqual(run(start, -17, 60).db, 0, "close enough is left alone");
// Pauses: silence holds the gain for as long as it lasts, and a noisy 2 s pause barely moves it.
const speech = run(start, -20, 60);
assert.deepStrictEqual(run(speech, -Infinity, 60), speech);
assert.deepStrictEqual(run(speech, -55, 60), speech);
near(run(speech, -40, 2).db, speech.db, 1);
// Something much quieter that lasts is still brought up.
near(run(run(start, -8, 60), -30, 120).db, MAX_BOOST, 1.5);
// The size of the steps does not matter (background pages are measured less often).
near(stepLevel({ level: -30, db: 0 }, -30, 1).db, run({ level: -30, db: 0 }, -30, 1).db, 1e-9);
console.log("rules ok");
