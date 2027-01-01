// Self-check for the loop detection. Run: node test.js
const assert = require("node:assert");
globalThis.JSWindowActorChild = globalThis.JSWindowActorParent = class {};

import("./ShortsScroll.sys.mjs").then(({ wrapped }) => {
  const at = (time, src = "a", duration = 38.281) => ({ src, time, duration });
  assert.ok(wrapped(at(38.176), at(0.001)), "looped");
  assert.ok(wrapped(at(1.3, "a", 1.5), at(0.1, "a", 1.5)), "a very short Short looped");
  assert.ok(!wrapped(undefined, at(0)), "first event");
  assert.ok(!wrapped(at(10), at(10.25)), "playing");
  assert.ok(!wrapped(at(20), at(0)), "you jumped back to the start");
  assert.ok(!wrapped(at(38.1), at(30)), "you jumped back a little");
  assert.ok(!wrapped(at(38.1), at(0, "b")), "you scrolled to another Short near the end");
  assert.ok(!wrapped(at(0.2, "a", 0.9), at(0.4, "a", 0.9)), "playing, under a second long");
  assert.ok(!wrapped(at(50, "a", Infinity), at(0, "a", Infinity)), "live");
  console.log("ok");
});
