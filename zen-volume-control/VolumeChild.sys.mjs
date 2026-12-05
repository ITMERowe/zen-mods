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
  #routed = new Map(); // element -> { source, gain, leveller }
  #own = new WeakMap(); // element -> the page's own volume, while this mod holds it lower
  #context = null;
  #waiting = new WeakSet(); // streaming elements to try again once they have played
  #asked = new WeakMap(); // element -> the one attempt to reload it with CORS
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
    const element = event.target;
    if (!element || (element.localName !== "video" && element.localName !== "audio")) return;
    if (!this.#known) {
      const state = await this.sendQuery("ZenVolume:Get").catch(() => null);
      if (!state) return;
      this.#state = state;
      this.#known = true;
    }
    await this.#apply(element);
    this.#meter();
  }

  async receiveMessage(message) {
    if (message.name === "ZenVolume:Level") {
      // The boost actually heard right now: the slider's dB minus what the limiter is holding back.
      const levels = [...this.#routed]
        .filter(([element, route]) => route.boosted && element.isConnected && !element.paused)
        .map(([, route]) => this.#state.db + route.ceiling.reduction);
      return levels.length ? Math.min(...levels) : null;
    }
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
    const { db, mono, normalize } = this.#state;
    const volume = gainOf(db);
    let route = this.#routed.get(element);
    if (!route) {
      if (isNeutral(this.#state)) {
        this.#restore(element); // untouched pages stay untouched
        return true;
      }
      route = await this.#route(element);
    }
    if (route) {
      this.#level(route, normalize);
      route.gain.gain.value = volume;
      this.#ceiling(route, db > 0);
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

  // Most music already peaks near full scale, so a boost past a few dB hits the digital ceiling and only
  // clips: it gets harsher, not louder. While boosting, a fast limiter holds peaks just under the ceiling,
  // so the extra dB raise the quiet and middle parts instead. At 0 dB and below it is out of the path,
  // because a compressor adds its own makeup gain and the level must stay exact there.
  #ceiling(route, wanted) {
    if (wanted === route.boosted) return;
    route.gain.disconnect();
    if (wanted) {
      route.ceiling ??= this.#context.createDynamicsCompressor();
      const c = route.ceiling;
      c.threshold.value = -1;
      c.knee.value = 0;
      c.ratio.value = 20;
      c.attack.value = 0.001;
      c.release.value = 0.1;
      route.gain.connect(c);
      c.connect(this.#context.destination);
    } else {
      route.ceiling?.disconnect();
      route.gain.connect(this.#context.destination);
    }
    route.boosted = wanted;
  }

  // Normalising puts a level meter, an automatic gain and a limiter between the media and the volume.
  #level(route, wanted) {
    if (wanted === !!route.leveller) return;
    const context = this.#context;
    route.source.disconnect();
    if (!wanted) {
      route.leveller.auto.disconnect();
      route.leveller.limiter.disconnect();
      route.leveller = null;
      route.source.connect(route.gain);
      return;
    }
    const meter = context.createAnalyser();
    meter.fftSize = 2048;
    const auto = context.createGain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    route.source.connect(meter);
    route.source.connect(auto);
    auto.connect(limiter);
    limiter.connect(route.gain);
    route.leveller = { meter, auto, limiter, db: 0, samples: new Float32Array(meter.fftSize) }; // our own array: reading the page's is not allowed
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
      for (const { leveller } of active()) {
        leveller.meter.getFloatTimeDomainData(leveller.samples);
        let sum = 0;
        let peak = 0;
        for (let i = 0; i < leveller.samples.length; i++) {
          const value = leveller.samples[i];
          sum += value * value;
          peak = Math.max(peak, Math.abs(value));
        }
        const toDb = v => (v > 0 ? 20 * Math.log10(v) : -Infinity);
        leveller.db = this.#math.nextAutoGain(leveller.db, toDb(Math.sqrt(sum / leveller.samples.length)), toDb(peak));
        leveller.auto.gain.value = this.#math.gainOf(leveller.db);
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
    let attempt = this.#asked.get(element);
    if (!attempt) {
      attempt = this.#reloadWithCors(element, src);
      this.#asked.set(element, attempt);
    }
    return attempt;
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
    // No time limit here: the server already allowed CORS, so a slow server must not cause a second reload.
    const ready = loads(element);
    element.crossOrigin = "anonymous";
    element.load();
    if (!(await ready)) {
      element.removeAttribute("crossorigin");
      element.load();
      return false;
    }
    element.currentTime = currentTime;
    element.playbackRate = playbackRate;
    if (!paused) element.play().catch(() => {});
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
      const route = { source, gain, leveller: null, ceiling: null, boosted: false };
      this.#routed.set(element, route);
      return route;
    } catch (err) {
      // InvalidStateError: the page already routes this element itself. Anything else is a real failure.
      if (err?.name !== "InvalidStateError") console.error("[zen-volume-control] could not boost", element.currentSrc, err);
      return null;
    }
  }
}
