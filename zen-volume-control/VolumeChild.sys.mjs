// Zen Volume Control, page side (a JSWindowActor child: one per frame, in the page's process).
// It touches only this tab's <video> and <audio> elements. The gain-node method comes from
// Volume Control by Dustin Fechner and Chaython Meredith (ISC, see LICENSE).

// Routing a media element through Web Audio goes silent for some media, and cannot be undone. So it is
// done only when it is known to work; otherwise only the element's own volume is lowered.
export function canRoute(element, pageOrigin) {
  if (element.srcObject) return false; // live streams: calls, cameras
  const src = element.currentSrc;
  if (!src) return false;
  let url;
  try {
    url = new URL(src);
  } catch {
    return false;
  }
  if (needsProof(element)) return false;
  if (url.protocol === "blob:" || url.protocol === "data:") return true;
  // A file from another site is only readable when the page asked for it with CORS.
  return url.origin === pageOrigin || element.crossOrigin !== null;
}

// Protected (DRM) media can be boosted in Firefox and Zen, but only once the site has attached its keys:
// attaching them to an already routed element fails and breaks playback (idea from Chaython Meredith's
// fork). A streaming (blob) player without keys may still be about to get them. Having actually played
// proves it needs none, because protected media cannot play a moment without them.
export function needsProof(element) {
  if (element.mediaKeys || !element.currentSrc?.startsWith("blob:")) return false;
  const played = element.played;
  for (let i = 0; i < played.length; i++) if (played.end(i) > played.start(i)) return false;
  return true;
}

export class ZenVolumeChild extends JSWindowActorChild {
  #state = { db: 0, mono: false, normalize: false };
  // shortcut: routed elements are kept until the page navigates; free them if an endless feed shows memory growth.
  #routed = new Map(); // element -> { source, gain, leveller }
  #own = new WeakMap(); // element -> the page's own volume, while this mod holds it lower
  #context = null;
  #waiting = new WeakSet(); // streaming elements to try again once they have played
  #asked = new WeakMap(); // element -> { src, attempt }: one CORS reload per file
  #rules = null;
  #timer = 0;
  #known = false; // the setting has been asked for once; ZenVolume:Set keeps it current after that
  #triedResume = false; // during one ZenVolume:Set, the engine is woken at most once

  // Loaded on first use, so that test.mjs can import this file outside Zen.
  get #math() {
    this.#rules ??= ChromeUtils.importESModule("chrome://sine/content/zen-volume-control/rules.sys.mjs");
    return this.#rules;
  }

  async handleEvent(event) {
    // A page restored by Back keeps its old boost: ask for the tab's setting again.
    if (event.type === "pageshow") {
      if (!event.persisted || !this.#known) return;
      const data = await this.sendQuery("ZenVolume:Get").catch(() => null);
      if (data) await this.receiveMessage({ name: "ZenVolume:Set", data });
      return;
    }
    const element = event.target;
    if (!element || (element.localName !== "video" && element.localName !== "audio")) return;
    if (!this.#known) {
      const state = await this.sendQuery("ZenVolume:Get").catch(() => null);
      if (!state) return;
      this.#state = state;
      this.#known = true;
    }
    this.#triedResume = false; // a blocked start must not stop later plays from trying
    await this.#apply(element);
    this.#meter();
  }

  async receiveMessage(message) {
    if (message.name !== "ZenVolume:Set") return null;
    this.#state = message.data;
    this.#known = true;
    const report = { media: 0, limited: 0, routed: 0, engine: "", autoDb: 0 };
    const document = this.contentWindow?.document;
    if (!document) return report;
    // Videos scrolled out of a feed leave the page: skip them. Their entries stay, because a page may put
    // the element back, and a Web Audio source cannot be made twice for one element.
    const routedHere = [...this.#routed.keys()].filter(element => element.isConnected);
    const elements = new Set([...document.querySelectorAll("video, audio"), ...routedHere]);
    this.#triedResume = false;
    try {
      for (const element of elements) {
        report.media++;
        if (!(await this.#apply(element))) report.limited++;
      }
    } finally {
      this.#triedResume = false;
    }
    this.#meter();
    report.routed = this.#routed.size;
    report.engine = this.#context?.state ?? "";
    report.autoDb = [...this.#routed.values()].find(r => r.leveller)?.leveller.db ?? 0;
    return report;
  }

  didDestroy() {
    try {
      this.contentWindow?.clearInterval(this.#timer);
    } catch {}
  }

  // Returns true when the element has exactly the asked-for sound.
  async #apply(element) {
    const { isNeutral, gainOf } = this.#math;
    let route = this.#routed.get(element);
    if (!route) {
      if (isNeutral(this.#state)) {
        this.#restore(element); // untouched pages stay untouched
        return true;
      }
      route = await this.#route(element);
    } else if (element.currentSrc && !canRoute(element, this.contentWindow?.location.origin)) {
      await this.#askCors(element); // a new file from another site would play silent through Web Audio
    }
    // Read after the waits: the setting may have changed meanwhile.
    const { db, mono, normalize } = this.#state;
    const volume = gainOf(db);
    if (route) {
      this.#level(route, normalize);
      route.gain.gain.value = volume;
      route.gain.channelCountMode = mono ? "explicit" : "max";
      route.gain.channelCount = mono ? 1 : 2;
      return true;
    }
    // Fallback: quieter only, through the element itself. No boost, mono or normalising.
    if (db >= 0) {
      this.#restore(element);
      return db === 0 && !mono && !normalize;
    }
    if (!this.#own.has(element)) this.#own.set(element, element.volume);
    element.volume = Math.max(0, Math.min(1, this.#own.get(element) * volume));
    return !mono && !normalize;
  }

  // Normalising: source -> automatic gain -> volume -> limiter, so that a boost is limited too. The level is
  // measured beside that path, weighted roughly as the ear hears it: less bass, more treble.
  #level(route, wanted) {
    if (wanted === !!route.leveller) return;
    const context = this.#context;
    const { source, gain } = route;
    source.disconnect();
    gain.disconnect();
    if (!wanted) {
      route.leveller.auto.disconnect();
      route.leveller.limiter.disconnect();
      route.leveller = null;
      source.connect(gain);
      gain.connect(context.destination);
      return;
    }
    const highpass = context.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 100;
    highpass.Q.value = 0.7;
    const shelf = context.createBiquadFilter();
    shelf.type = "highshelf";
    shelf.frequency.value = 1500;
    shelf.gain.value = 4;
    const meter = context.createAnalyser();
    meter.fftSize = 4096;
    source.connect(highpass);
    highpass.connect(shelf);
    shelf.connect(meter);
    const auto = context.createGain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.1;
    source.connect(auto);
    auto.connect(gain);
    gain.connect(limiter);
    limiter.connect(context.destination);
    route.leveller = { meter, auto, limiter, level: null, db: 0, time: context.currentTime, samples: new Float32Array(meter.fftSize) }; // our own array: reading the page's is not allowed
  }

  // Measures every normalised element about ten times a second; stops when none is left.
  #meter() {
    const window = this.contentWindow;
    if (!window) return;
    const active = () => [...this.#routed].filter(([element, r]) => r.leveller && element.isConnected).map(([, r]) => r);
    if (!active().length) {
      window.clearInterval(this.#timer);
      this.#timer = 0;
      return;
    }
    if (this.#timer) return;
    this.#timer = window.setInterval(() => {
      const now = this.#context.currentTime;
      for (const { leveller } of active()) {
        leveller.meter.getFloatTimeDomainData(leveller.samples);
        let sum = 0;
        for (const value of leveller.samples) sum += value * value;
        const blockDb = 10 * Math.log10(sum / leveller.samples.length); // -Infinity in silence
        Object.assign(leveller, this.#math.stepLevel(leveller, blockDb, now - leveller.time));
        leveller.time = now;
        leveller.auto.gain.setTargetAtTime(this.#math.gainOf(leveller.db), now, 0.1);
      }
    }, 100);
  }

  #restore(element) {
    if (!this.#own.has(element)) return;
    element.volume = this.#own.get(element);
    this.#own.delete(element);
  }

  #applyOncePlayed(element) {
    if (this.#waiting.has(element)) return;
    this.#waiting.add(element);
    const check = async () => {
      if (needsProof(element)) return;
      element.removeEventListener("timeupdate", check);
      this.#waiting.delete(element);
      await this.#apply(element);
      this.#meter();
    };
    element.addEventListener("timeupdate", check);
  }

  // A file from another site loaded without CORS cannot be boosted. Many servers allow CORS when
  // asked, so a spare player asks first; only if that loads is the real one reloaded in place.
  #askCors(element) {
    if (element.mediaKeys || element.srcObject || element.crossOrigin !== null) return false;
    const src = element.currentSrc;
    if (!/^https?:/.test(src)) return false;
    let asked = this.#asked.get(element);
    if (asked?.src !== src) {
      asked = { src, attempt: this.#reloadWithCors(element, src) };
      this.#asked.set(element, asked);
    }
    return asked.attempt;
  }

  async #reloadWithCors(element, src) {
    const window = this.contentWindow;
    const loads = (media, timeout) =>
      new Promise(done => {
        media.addEventListener("loadedmetadata", () => done(true), { once: true });
        media.addEventListener("error", () => done(false), { once: true });
        if (timeout) window.setTimeout(() => done(false), timeout);
      });
    const spare = window.document.createElement("audio");
    spare.crossOrigin = "anonymous";
    spare.preload = "metadata";
    const allowed = loads(spare, 8000);
    spare.src = src;
    const ok = await allowed;
    spare.removeAttribute("src");
    spare.load();
    if (!ok || element.currentSrc !== src) return false;
    const { currentTime, paused, playbackRate } = element;
    const resume = () => {
      element.currentTime = currentTime;
      element.playbackRate = playbackRate;
      if (!paused) element.play().catch(() => {});
    };
    // No time limit here: the server already allowed CORS, so a slow server must not cause a second reload.
    const ready = loads(element);
    element.crossOrigin = "anonymous";
    element.load();
    if (!(await ready)) {
      element.removeAttribute("crossorigin");
      element.addEventListener("loadedmetadata", resume, { once: true });
      element.load();
      return false;
    }
    resume();
    return true;
  }

  async #route(element) {
    const window = this.contentWindow;
    if (!window) return null;
    if (needsProof(element)) {
      this.#applyOncePlayed(element);
      return null;
    }
    if (!canRoute(element, window.location.origin) && !(await this.#askCors(element))) return null;
    try {
      this.#context ??= new window.AudioContext();
      if (this.#context.state !== "running") {
        // One wait per Set call: on a feed with many videos, a 400 ms wait for each added up to seconds.
        if (this.#triedResume) return null;
        this.#triedResume = true;
        // Moving the slider happens outside the page, so autoplay blocking does not count it as a click.
        window.document.notifyUserGestureActivation?.();
        // A sleeping audio engine would mute the element: make sure it runs before connecting.
        await Promise.race([this.#context.resume(), new Promise(done => window.setTimeout(done, 400))]);
        if (this.#context.state !== "running") return null;
      }
      if (this.#routed.has(element)) return this.#routed.get(element);
      if (needsProof(element)) return null; // the source changed while waiting
      const source = this.#context.createMediaElementSource(element);
      const gain = this.#context.createGain();
      gain.channelInterpretation = "speakers";
      source.connect(gain);
      gain.connect(this.#context.destination);
      this.#restore(element);
      const route = { source, gain, leveller: null };
      this.#routed.set(element, route);
      return route;
    } catch (err) {
      // InvalidStateError: the page already routes this element itself. Anything else is a real failure.
      if (err?.name !== "InvalidStateError") console.error("[zen-volume-control] could not boost", element.currentSrc, err);
      return null;
    }
  }
}
