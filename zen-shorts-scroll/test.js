// Self-check for the loop detection, and for gliding when the page is drawn and jumping when it isn't. Run: node test.js
const assert = require("node:assert");
globalThis.JSWindowActorChild = globalThis.JSWindowActorParent = class {};

import("./ShortsScroll.sys.mjs").then(({ wrapped, ZenShortsScrollChild }) => {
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

  const play = (frames) => {
    const did = [];
    const list = { scrollTop: 0, clientHeight: 700, scrollTo: ({ top }) => did.push(`jump ${top}`) };
    const found = { "#shorts-container": list, "#navigation-button-down button": { click: () => did.push("glide") } };
    const child = new ZenShortsScrollChild();
    child.document = { location: { pathname: "/shorts/x" }, hidden: false, querySelector: (s) => found[s] };
    child.contentWindow = {
      localStorage: { getItem: () => "on" },
      requestAnimationFrame: (f) => frames && f(),
      windowUtils: { advanceTimeAndRefresh() {}, restoreNormalRefresh() {} },
    };
    const realNow = Date.now;
    let clock = 1000;
    Date.now = () => (clock += 250);
    for (const [time, ended] of [[37.6], [38.2, !frames], [0.1], [0.35]])
      child.handleEvent({ target: { src: "a", currentTime: time, duration: 38.281, ended, closest: () => true } });
    Date.now = realNow;
    return did;
  };
  assert.deepEqual(play(true), ["glide"], "drawn: one glide");
  assert.deepEqual(play(false), ["jump 700", "jump 700", "jump 700"], "not drawn: same Short each time, none skipped");
  console.log("ok");
});
