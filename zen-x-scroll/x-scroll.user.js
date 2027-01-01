// ==UserScript==
// @name         X Scroll
// @namespace    https://github.com/ITMERowe/x-scroll
// @version      0.2.0
// @description  Full-screening a video on X opens X's TikTok-style video feed, with a smooth transition both ways.
// @author       ITMERowe (based on x-scroll-mode by maiki74)
// @license      MIT
// @homepageURL  https://github.com/ITMERowe/x-scroll
// @downloadURL  https://raw.githubusercontent.com/ITMERowe/x-scroll/main/x-scroll.user.js
// @updateURL    https://raw.githubusercontent.com/ITMERowe/x-scroll/main/x-scroll.user.js
// @match        https://x.com/*
// @match        https://twitter.com/*
// @grant        none
// @inject-into  page
// @run-at       document-end
// ==/UserScript==

// X Scroll. Based on x-scroll-mode by maiki74 (MIT, see LICENSE).
// Runs in the page's own world (X's code patches history and calls requestFullscreen there), as a userscript or
// loaded by the Zen mod. Window members are always reached through `window`, never as bare globals.
(function xScroll() {
  if (window.__xScroll) return; // already running in this page
  window.__xScroll = true;
  const inViewer = () => /\/mediaviewer\/?$/i.test(window.location.pathname);
  const doc = window.document;

  // [, user, post id] of the post that holds `el`; a post's own page has no link to itself.
  const status = /^\/(\w+)\/status\/(\d+)/;
  const postOf = el =>
    [...(el.closest("article")?.querySelectorAll('a[href*="/status/"]') ?? [])]
      .map(a => a.getAttribute("href").match(status))
      .find(Boolean) ?? window.location.pathname.match(status);

  // Opens X's video feed at the post that holds `el`, starting at `at` seconds. The feed is a full page in X's
  // router; it loads on pushState because X's router watches it.
  const openFeed = (el, at) => {
    const m = postOf(el);
    if (!m) return false;
    openedId = m[2];
    const key = Math.random().toString(36).slice(2);
    // openedInApp makes the feed's close button go back in history (to where you were) instead of to the post.
    // key / __TSR_key / __TSR_index are what X's router writes itself. ?t= is X's own start time for the
    // feed's video: its player loads and starts at that second.
    window.history.pushState(
      { openedInApp: true, key, __TSR_key: key, __TSR_index: (window.history.state?.__TSR_index ?? 0) + 1 },
      "",
      `/${m[1]}/status/${m[2]}/mediaviewer${at > 0 ? `?t=${at.toFixed(3)}` : ""}`
    );
    wasInViewer = true;
    return true;
  };

  // X's router, found through React's bookkeeping on an element (X removes the global it is made under).
  let router;
  const routerOf = el => {
    try {
      for (let f = el[Object.keys(el).find(k => k.startsWith("__reactFiber$"))]; f && !router; f = f.return)
        if (f.memoizedProps?.router?.preloadRoute) router = f.memoizedProps.router;
    } catch {} // React's layout changed: no head start, nothing else lost
    return router;
  };

  // ---- Transition: a still of the video moves between its place in the timeline and the feed, over a
  // backdrop that fades, so neither half-loaded page shows. ----
  let openedId = null;
  let feedStart = null; // the feed's video right after opening, and its source
  const EASE = "cubic-bezier(.2,.8,.2,1)";
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stage = doc.createElement("div");
  stage.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;contain:strict";
  const backdrop = doc.createElement("div");
  backdrop.style.cssText = "position:absolute;inset:0;background:#000";
  const card = doc.createElement("canvas"); // the still: one frame of the video, drawn here
  card.style.cssText =
    "position:absolute;object-fit:contain;background:#000;border-radius:16px;box-shadow:0 24px 80px rgba(0,0,0,.55)";
  stage.append(backdrop, card);

  const box = r => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const place = r => Object.assign(card.style, box(r));
  let flight; // the still's running move
  // Moves the still from where it is to rect `to`. Only transform animates, so Firefox runs it off the main
  // thread and it stays smooth while X builds the feed; a change of shape animates the box instead, so the
  // picture is never stretched.
  const move = (to, ms) => {
    const from = card.getBoundingClientRect();
    flight?.cancel();
    place(to);
    const sx = from.width / to.width;
    const sy = from.height / to.height;
    const frames =
      Math.abs(sx / sy - 1) > 0.02
        ? [box(from), box(to)]
        : [
            {
              transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px, ${
                from.top + from.height / 2 - to.top - to.height / 2}px) scale(${sx}, ${sy})`,
              borderRadius: `${16 / sx}px / ${16 / sy}px`, // scaled back, so the corners stay 16px all the way
            },
            { transform: "none", borderRadius: "16px" },
          ];
    flight = card.animate(frames, { duration: calm() ? 0 : ms, easing: EASE });
    return flight.finished.catch(() => {});
  };
  const fadeTo = (el, to, ms) => {
    const from = window.getComputedStyle(el).opacity;
    el.style.opacity = to;
    return el.animate([{ opacity: from }, { opacity: to }], { duration: ms, easing: "ease" }).finished.catch(() => {});
  };
  // The still shrinks a little and fades where it is.
  const vanish = ms => {
    if (!calm()) card.animate([{ transform: "scale(1)" }, { transform: "scale(.92)" }], { duration: ms, easing: EASE });
    return fadeTo(card, 0, ms);
  };
  const snapshot = video => {
    try {
      card.width = video.videoWidth || 16;
      card.height = video.videoHeight || 9;
      card.getContext("2d").drawImage(video, 0, 0, card.width, card.height);
    } catch {
      card.getContext("2d")?.clearRect(0, 0, card.width, card.height); // nothing to draw yet: a black card
    }
  };
  const show = (backdropOpacity, withCard) => {
    backdrop.style.opacity = backdropOpacity;
    card.style.opacity = withCard ? 1 : 0;
    if (!stage.isConnected) doc.documentElement.append(stage);
  };
  // Where the feed will most likely put the video, before it exists: left of the replies panel, centred.
  const guessFeedRect = aspect => {
    const areaW = window.innerWidth - (window.innerWidth >= 1000 ? 350 : 0) - 62;
    const areaH = window.innerHeight - 128;
    const width = Math.max(1, Math.min(areaW, areaH * aspect));
    const height = width / aspect;
    return { left: 16 + (areaW - width) / 2, top: (window.innerHeight - 48 - height) / 2, width, height };
  };
  const nextFrames = () =>
    new window.Promise(done => window.requestAnimationFrame(() => window.requestAnimationFrame(done)));
  // Resolves once the video has put a frame on screen (or after half a second, if it cannot say).
  const painted = v =>
    new window.Promise(done => {
      v.requestVideoFrameCallback?.(() => done());
      window.setTimeout(done, 500);
    });

  // Resolves when `ready()` is true, or after `max` ms whatever happens.
  const until = (ready, max) =>
    new window.Promise(done => {
      const start = window.performance.now();
      const tick = () =>
        ready() || window.performance.now() - start > max ? done() : window.requestAnimationFrame(tick);
      tick();
    });
  // The feed's own video sits in X's video frame (the element carrying --immersive-card-width); videos elsewhere
  // in the feed belong to the replies panel.
  const FRAME = '[style*="--immersive-card-width"]';
  // The feed may keep the videos before and after loaded too: the one on screen is the one across the middle.
  const mainVideo = () => {
    const mid = window.innerHeight / 2;
    const all = [...doc.querySelectorAll(`${FRAME} video`)];
    return all.find(v => {
      const r = v.getBoundingClientRect();
      return r.top <= mid && r.bottom >= mid;
    }) ?? all[0];
  };

  // X keeps no place for a timeline video: back from the feed, the post gets a new player at 0:00 (and another
  // whenever X rebuilds the post). `resume` is where the opened post's video carries on, and how long that video
  // is (a post can hold several). Each new video of it is moved there once; after that it is yours.
  let resume = null; // { at, duration, moved }
  const carryOn = e => {
    const v = e.target;
    if (!resume || v.localName !== "video" || inViewer()) return;
    if (resume.moved.has(v)) {
      // it has played on from there: players X builds later start as X starts them
      if (e.type === "timeupdate" && !v.paused && v.currentTime > resume.at + 2) resume = null;
    } else if (Math.abs(v.duration - resume.duration) < 1 && v.closest("article") && postOf(v)?.[2] === openedId) {
      resume.moved.add(v);
      v.currentTime = resume.at;
    }
  };
  // a new player may load before X puts it in its post, so later events are taken too
  ["loadedmetadata", "canplay", "play", "playing", "timeupdate"].forEach(type =>
    window.addEventListener(type, carryOn, true)
  );

  let lastPress = { target: null, time: 0 };
  window.addEventListener(
    "pointerdown",
    e => {
      lastPress = { target: e.target, time: window.performance.now() };
      // A press on a button of a timeline video may be the full-screen one: X starts fetching the feed now.
      const player = !inViewer() && e.target.closest?.('[data-testid="videoPlayer"]');
      const m = player && e.target.closest('button, [role="button"]') && postOf(player);
      if (m) routerOf(player)?.preloadRoute({ to: `/${m[1]}/status/${m[2]}/mediaviewer` })?.catch?.(() => {});
    },
    true
  );
  // In the feed, a reply's video may only play when you clicked that reply; otherwise the feed's video plays.
  window.addEventListener(
    "play",
    e => {
      const v = e.target;
      if (!inViewer() || v.localName !== "video" || v.closest(FRAME)) return;
      const reply = v.closest("article") ?? v.parentElement;
      if (reply.contains(lastPress.target) && window.performance.now() - lastPress.time < 2000) return;
      v.pause();
      mainVideo()?.play().catch(() => {});
    },
    true
  );

  let run = 0; // a newer open or close takes over the still and the backdrop
  const enterFeed = async (player, args) => {
    const me = ++run;
    const post = player.closest("article") ?? player; // a video player may sit outside the post
    const video = player.localName === "video" ? player : player.querySelector("video");
    const from = (video ?? player).getBoundingClientRect();
    const aspect = video?.videoWidth ? video.videoWidth / video.videoHeight : from.width / from.height || 16 / 9;
    if (video) snapshot(video);
    place(from);
    show(0, Boolean(video));
    const wasPlaying = video && !video.paused;
    video?.pause();
    // carry on from exactly where it was playing (from the start if it had finished)
    const at = video && video.currentTime < (video.duration || Infinity) - 0.3 ? video.currentTime : 0;
    // X starts loading the feed right away; the feed page is black, so the swap disappears into the dimming
    // No feed for this video (a broadcast, a message): give it ordinary full screen.
    if (!openFeed(post, at)) {
      stage.remove();
      if (wasPlaying) video.play().catch(() => {});
      return realRequest.apply(player, args);
    }
    const guess = guessFeedRect(aspect);
    const flying = move(guess, 520); // keeps moving while the feed loads underneath
    fadeTo(backdrop, 1, 200);
    // land as soon as the feed has laid out its video: the still is a frame of that same video
    await until(() => mainVideo()?.getBoundingClientRect().width > 0, 3000);
    if (me !== run) return;
    let main = mainVideo();
    const to = main?.getBoundingClientRect();
    // the guess is normally right: fly again only when it was not
    const off = to && Math.abs(to.left - guess.left) + Math.abs(to.top - guess.top) + Math.abs(to.width - guess.width);
    await (off > 2 ? move(to, 320) : flying);
    if (me !== run) return;
    fadeTo(backdrop, 0, 220); // the feed shows around the still while the video gets its first frame
    await until(() => (main = mainVideo())?.readyState >= 2, 3000);
    if (me !== run) return;
    if (main) {
      main.play().catch(() => {});
      feedStart = { video: main, src: main.currentSrc };
      await painted(main);
    }
    if (me !== run) return;
    await fadeTo(card, 0, 180);
    if (me === run) stage.remove();
  };

  // X's full-screen request for a timeline video opens the feed instead, so the screen never goes full screen.
  const isVideo = el => el.matches?.('video, [data-testid="videoPlayer"], :has(video)');
  const realRequest = window.Element.prototype.requestFullscreen;
  window.Element.prototype.requestFullscreen = function (...args) {
    if (inViewer() || !isVideo(this)) return realRequest.apply(this, args);
    return enterFeed(this, args);
  };

  // Leaving the feed (X's close button, Back, Esc all go back in history): the still shrinks back into its
  // post while the timeline fades in.
  let wasInViewer = inViewer();
  window.addEventListener("popstate", async () => {
    const leaving = wasInViewer && !inViewer();
    wasInViewer = inViewer();
    // after a visit to another page the feed is not on screen: nothing to animate, no black flash
    if (!leaving) return;
    const me = ++run; // stops an open that is still loading
    if (!mainVideo()) {
      resume = null;
      return stage.remove();
    }
    const main = mainVideo(); // X has not redrawn yet: the feed is still on screen
    const from = main?.getBoundingClientRect();
    // scrolled on to other videos? then this one has no place in the timeline to fly back to
    const sameVideo = Boolean(main && feedStart && main === feedStart.video && main.currentSrc === feedStart.src);
    // The same video: the post carries on from the feed's time, the frame the still shows (from the start if it
    // had finished). Read now: X empties the feed's video as the feed goes, and its time is 0 from then on.
    resume =
      sameVideo && main.currentTime > 0 && main.currentTime < main.duration - 0.3
        ? { at: main.currentTime, duration: main.duration, moved: new window.WeakSet() }
        : null;
    if (main && from.width) {
      snapshot(main);
      place(from);
    }
    show(1, Boolean(main && from.width));
    // the timeline is back once its posts are on screen; then two frames for X to restore the scroll position
    await until(() => !doc.querySelector("[data-immersive-viewer]") && doc.querySelector("article"), 2000);
    await nextFrames();
    if (me !== run) return;
    const target = openedId &&
      [...doc.querySelectorAll(`article a[href*="/status/${openedId}"]`)]
        .map(a => a.closest("article")?.querySelector('[data-testid="videoPlayer"], video'))
        .find(Boolean);
    const r = target?.getBoundingClientRect();
    const visible = sameVideo && card.style.opacity === "1" && r && r.width && r.bottom > 0 && r.top < window.innerHeight;
    await window.Promise.all([fadeTo(backdrop, 0, 380), visible ? move(r, 420) : vanish(300)]);
    if (visible && me === run) await fadeTo(card, 0, 180);
    if (me === run) stage.remove();
  });

  // The video feed's stats column (likes, replies, reposts, views, bookmarks, share), named after X's own layout.
  const FEED_CSS = `
  [data-immersive-viewer] [class*="w-(--immersive-rail-width)"] {
    display: none !important;
  }

  /* Bigger video. X's frame keeps 48px left and 80px right for its up/down arrows; 46px right is enough. */
  [data-immersive-viewer] [class*="lg:ps-12"][class*="lg:pe-20"] {
    padding-inline: 16px 46px !important;
  }

  /* The arrows centred in that 46px, so the space either side of them is the same. */
  [data-immersive-viewer] [class*="end-5"][class*="top-1/2"][class*="flex-col"] {
    inset-inline-end: 0 !important;
    width: 46px;
    align-items: center;
  }

  /* X's card width also keeps room for the hidden stats column (96px); use the full width instead. */
  [data-immersive-viewer] [style*="--immersive-card-width"] {
    --immersive-card-width: min(100cqw, calc((100cqh - var(--spacing-immersive-controls-bar)) * var(--immersive-aspect-ratio))) !important;
  }`;

  // Styles go in as a constructed sheet: x.com's content rules block <style> elements, not these.
  const sheet = new window.CSSStyleSheet();
  sheet.replaceSync(FEED_CSS);
  doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
})();
