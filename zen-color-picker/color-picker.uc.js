// Zen Color Picker: replaces the controls under Zen's "Edit theme" dot grid with labelled sections:
// Color (with Gradient) and Effects (Opacity, Grain). Hooks gZenThemePicker (modules/zen/ZenGradientGenerator.mjs).
(async () => {
  // Sine can run this before the window is ready, or twice.
  if (document.readyState !== "complete" || window.zcpLoaded) return;
  window.zcpLoaded = true;
  const BASE = "chrome://sine/content/zen-color-picker/";
  const PREF = "zen-color-picker.spaces"; // JSON: { [workspace uuid]: { gradient: { on, angle, stops } } }
  const HTML = "http://www.w3.org/1999/xhtml";
  const C = ChromeUtils.importESModule(BASE + "colors.sys.mjs");

  // Hook in as soon as the picker object exists, before Zen paints the spaces, so a saved gradient is
  // drawn from the first frame instead of after a flash of the flat colour.
  // Gives up after about 10 s (600 frames): a window without the picker must not poll forever.
  for (let frames = 0; !window.gZenThemePicker; frames++) {
    if (frames > 600) return;
    await new Promise(r => requestAnimationFrame(r));
  }
  const P = gZenThemePicker;
  if (!P.promiseInitialized) return; // private and blank windows have no theme panel
  const $ = id => document.getElementById(id);

  // ---- per-space extras, kept in a pref so Zen's own theme object stays untouched ----
  // null when the saved text cannot be read: then nothing is saved, so other spaces' gradients survive.
  const readAll = () => {
    try { return JSON.parse(Services.prefs.getStringPref(PREF, "{}")) || {}; } catch { return null; }
  };
  const extras = uuid => readAll()?.[uuid] ?? {};
  const saveExtras = (uuid, patch) => {
    const all = readAll();
    if (!all) return console.error("[zen-color-picker] saved gradients unreadable, not saving:", PREF);
    all[uuid] = { ...all[uuid], ...patch };
    Services.prefs.setStringPref(PREF, JSON.stringify(all));
  };
  const spaceId = () => P.editingWorkspaceId ?? window.gZenWorkspaces?.activeWorkspace;

  // ---- hooks ----
  const origGradient = P.getGradient;
  P.getGradient = function (colors, forToolbar) {
    const native = origGradient.call(this, colors, forToolbar); // keeps Zen's side effects (algorithm, lightness)
    // shortcut: outside getGradientForWorkspace the space is guessed as the edited/active one, fine for a single window.
    const g = extras(this._zcpUuid ?? spaceId()).gradient;
    if (!g?.on) return native;
    // The Opacity slider fades the gradient too, by the real opacity: the slider's 100 % is Zen's 70 %,
    // so a gradient at "100 %" is drawn at 70 %.
    const o = $("PanelUI-zen-gradient-generator-opacity");
    const alpha = o ? C.realOpacity(this.currentOpacity ?? 0.5, parseFloat(o.min), parseFloat(o.max)) : 1;
    return C.gradientCss(g, alpha) || native;
  };
  const origForWorkspace = P.getGradientForWorkspace;
  P.getGradientForWorkspace = function (workspace, opts) {
    this._zcpUuid = workspace.uuid;
    try { return origForWorkspace.call(this, workspace, opts); } finally { delete this._zcpUuid; }
  };
  const refresh = () => {
    P.invalidateGradientCache(spaceId());
    P.updateCurrentWorkspace(true); // live; Zen saves on panel close
  };
  await P.promiseInitialized;
  // If Zen still painted a space before the hooks were in, drop those cached backgrounds and repaint.
  for (const [uuid, x] of Object.entries(readAll() ?? {})) if (x?.gradient?.on) P.invalidateGradientCache(uuid);
  P.onWorkspaceChange(gZenWorkspaces.getActiveWorkspace());

  // ---- UI helpers (textContent only) ----
  const el = (tag, props = {}, ...kids) => {
    const e = document.createElementNS(HTML, tag);
    for (const [k, v] of Object.entries(props)) k === "text" ? (e.textContent = v) : k in e ? (e[k] = v) : e.setAttribute(k, v);
    e.classList.add("no-squircles"); // Zen squares off rounded corners otherwise; circles must stay round
    e.append(...kids);
    return e;
  };
  const slider = (min, max) => el("input", { type: "range", min, max, className: "zcp-slider" });
  const out = () => el("span", { className: "zcp-out" });
  const section = (title, ...kids) =>
    el("section", { className: "zcp-section" },
      el("span", { className: "zcp-title", text: title }),
      ...kids);
  const field = (label, ...kids) => el("label", { className: "zcp-field" }, el("span", { className: "zcp-label", text: label }), ...kids);

  // ---- Color: square + hue + hex, for the selected dot ----
  let hsv = [0, 0, 100], selected = null;
  const sv = el("div", { className: "zcp-sv", title: "Drag: left/right = saturation, up/down = brightness" });
  const svThumb = el("div", { className: "zcp-sv-thumb" });
  sv.append(svThumb);
  const hue = slider(0, 360);
  hue.classList.add("zcp-hue");
  const swatch = el("span", { className: "zcp-swatch" });
  const hex = el("input", { type: "text", className: "zcp-input", maxLength: 7, spellcheck: false, placeholder: "#2a1a8a" });

  const selectedDot = () =>
    (selected?.isConnected && selected) || P.panel.querySelector(".zen-theme-picker-dot.primary");

  function show(rgb, from) {
    if (from !== "sv" && from !== "hue") hsv = C.rgbToHsv(rgb);
    const h = C.rgbToHex(rgb);
    if (from !== "hex") hex.value = h;
    swatch.style.background = h;
    sv.style.setProperty("--zcp-color", h);
    hue.value = hsv[0];
    sv.style.setProperty("--zcp-hue", `hsl(${hsv[0]}, 100%, 50%)`);
    // Keep the whole 38px marker inside the square: its centre moves 19px in from each edge.
    svThumb.style.left = `calc(19px + (100% - 38px) * ${hsv[1] / 100})`;
    svThumb.style.top = `calc(19px + (100% - 38px) * ${(100 - hsv[2]) / 100})`;
  }

  function apply(rgb, from) {
    show(rgb, from);
    // With the gradient on, the square, hue and hex edit the selected stop instead of the space's dot.
    if (editingStop()) return editSelected({ c: C.rgbToHex(rgb) });
    const dot = selectedDot();
    if (!dot) {
      P.createDot({ c: rgb, isPrimary: true }); // first dot; createDot updates the space itself
      return;
    }
    const { x, y } = P.calculateInitialPosition(rgb);
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.setAttribute("data-position", P.getJSONPos(x, y));
    dot.style.setProperty("--zen-theme-picker-dot-color", `rgb(${rgb.join(", ")})`);
    const entry = P.dots.find(d => d.element === dot);
    if (entry) entry.position = { x, y };
    P.updateCurrentWorkspace(true);
  }

  function readDot() {
    const m = selectedDot()?.style.getPropertyValue("--zen-theme-picker-dot-color").match(/\d+/g);
    show(m ? m.slice(0, 3).map(Number) : [255, 255, 255]);
  }

  hex.addEventListener("change", () => {
    const rgb = C.hexToRgb(hex.value);
    rgb ? apply(rgb, "hex") : readDot(); // invalid input: put the dot's colour back
  });
  hue.addEventListener("input", () => { hsv[0] = +hue.value; apply(C.hsvToRgb(hsv), "hue"); });
  const svMove = e => {
    const r = sv.getBoundingClientRect();
    hsv[1] = Math.round(Math.min(1, Math.max(0, (e.clientX - r.left - 19) / (r.width - 38))) * 100);
    hsv[2] = Math.round((1 - Math.min(1, Math.max(0, (e.clientY - r.top - 19) / (r.height - 38)))) * 100);
    apply(C.hsvToRgb(hsv), "sv");
  };
  sv.addEventListener("pointerdown", e => { sv.setPointerCapture(e.pointerId); svMove(e); });
  sv.addEventListener("pointermove", e => sv.hasPointerCapture(e.pointerId) && svMove(e));

  // Clicking a dot in Zen's grid selects it for the Color section.
  P.panel.addEventListener("mousedown", e => {
    const dot = e.target.closest?.(".zen-theme-picker-dot");
    if (dot) { selected = dot; setTimeout(readDot, 0); }
  }, true);

  // ---- Opacity: drives Zen's own (now hidden) slider ----
  const nativeOpacity = $("PanelUI-zen-gradient-generator-opacity");
  const omin = () => parseFloat(nativeOpacity.min), omax = () => parseFloat(nativeOpacity.max);
  const opacity = slider(0, 100), opacityOut = out();
  const showOpacity = () => {
    opacity.value = C.opacityToPct(parseFloat(nativeOpacity.value), omin(), omax());
    opacityOut.textContent = `${opacity.value}%`;
  };
  opacity.addEventListener("input", () => {
    nativeOpacity.value = C.pctToOpacity(+opacity.value, omin(), omax());
    nativeOpacity.dispatchEvent(new Event("input", { bubbles: true }));
    opacityOut.textContent = `${opacity.value}%`;
  });

  // ---- Grain: replaces Zen's hidden dial ----
  const grain = slider(0, 100), grainOut = out();
  grain.addEventListener("input", () => {
    P.currentTexture = +grain.value / 100;
    if (P.currentTexture && P.currentTextureType === "none") P.currentTextureType = "grain"; // "none" draws nothing
    grainOut.textContent = `${grain.value}%`;
    P.updateCurrentWorkspace(true);
  });

  // ---- Gradient ----
  const gOn = el("input", { type: "checkbox", className: "zcp-switch", title: "Paint the space with a gradient" });
  // Photoshop-style angle: a round dial with a needle (drag it; Shift snaps to 15°) and a degree box.
  const gDial = el("div", { className: "zcp-dial", title: "Drag to set the angle; hold Shift to snap to 15°" },
    el("div", { className: "zcp-dial-needle" }));
  const gAngle = el("input", { type: "number", min: 0, max: 359, className: "zcp-input zcp-deg" });
  const gAngleOut = el("span", { className: "zcp-deg-sign", text: "°" });
  const showAngle = a => { gAngle.value = a; gDial.style.setProperty("--zcp-angle", `${a}deg`); };
  // Photoshop-style stop editor: the gradient bar with stop markers under it. Click under the bar to add a
  // stop, drag a marker to move it, drag it down off the bar to remove it. The selected stop is coloured
  // with the Color square, hue and hex above.
  const MAX_STOPS = 8;
  const gBar = el("div", { className: "zcp-gbar" });
  const gTrack = el("div", { className: "zcp-gtrack", title: "Click to add a stop. Drag a stop to move it, or down to remove it. Select one to colour it with the square above." });
  let gSel = 0;
  const gradient = () => extras(spaceId()).gradient ?? { on: false, angle: 135, stops: [] };
  const barCss = stops => C.gradientCss({ angle: 90, stops }) ?? "none";

  function drawGradient() {
    const g = gradient();
    const stops = C.normStops(g.stops);
    gSel = Math.max(0, Math.min(gSel, stops.length - 1));
    gOn.checked = !!g.on;
    gBody.hidden = !g.on;
    showAngle(g.angle);
    gBar.style.background = barCss(stops);
    gTrack.replaceChildren(...stops.map((s, i) => {
      const m = el("div", { className: "zcp-gstop" });
      m.dataset.i = i;
      m.style.left = `${s.p}%`;
      m.style.setProperty("--zcp-stop", s.c);
      m.toggleAttribute("selected", i === gSel);
      return m;
    }));
  }
  function setGradient(patch, redraw = true) {
    const g = { ...gradient(), ...patch };
    if (C.normStops(g.stops).length < 2) g.on = false; // a gradient needs two stops
    saveExtras(spaceId(), { gradient: g });
    if (redraw) drawGradient(); else gBar.style.background = barCss(g.stops);
    refresh();
  }
  const byLoc = (a, b) => a.p - b.p; // sorts in place, keeping each stop object (and so the selection)

  gTrack.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    const r = gTrack.getBoundingClientRect();
    const locAt = x => Math.round(Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100)));
    const work = C.normStops(gradient().stops);
    let stop = work[e.target.closest?.(".zcp-gstop")?.dataset.i];
    if (!stop) {
      if (work.length >= MAX_STOPS) return;
      stop = { c: C.colorAt(work, locAt(e.clientX)), p: locAt(e.clientX) };
      work.push(stop);
      work.sort(byLoc);
    }
    gSel = work.indexOf(stop);
    setGradient({ stops: work });
    const marker = gTrack.children[gSel];
    let removing = false;
    gTrack.setPointerCapture(e.pointerId);
    const move = ev => {
      stop.p = locAt(ev.clientX);
      removing = ev.clientY - r.bottom > 24 && work.length > 2;
      marker.style.left = `${stop.p}%`;
      marker.toggleAttribute("removing", removing);
      setGradient({ stops: removing ? work.filter(s => s !== stop) : work }, false);
    };
    const up = () => {
      gTrack.removeEventListener("pointermove", move);
      gTrack.removeEventListener("lostpointercapture", up);
      const final = (removing ? work.filter(s => s !== stop) : work).sort(byLoc);
      gSel = removing ? 0 : final.indexOf(stop);
      setGradient({ stops: final });
      syncColorTarget();
    };
    gTrack.addEventListener("pointermove", move);
    gTrack.addEventListener("lostpointercapture", up); // also fires when a drag is cancelled
    syncColorTarget();
  });
  function editingStop() {
    const g = gradient();
    return !!g.on && C.normStops(g.stops).length >= 2;
  }
  // Points the Color square at what it edits: the selected stop (gradient on) or the space's dot.
  function syncColorTarget() {
    const s = editingStop() && C.normStops(gradient().stops)[gSel];
    s ? show(C.hexToRgb(s.c)) : readDot();
    colorTitle.textContent = s ? `Color · stop ${gSel + 1}` : "Color";
  }
  function editSelected(patch) {
    const work = C.normStops(gradient().stops);
    if (!work[gSel]) return;
    const stop = Object.assign(work[gSel], patch);
    work.sort(byLoc);
    gSel = work.indexOf(stop);
    setGradient({ stops: work });
  }
  gOn.addEventListener("change", () => {
    const g = gradient();
    // Turning it on with no stops starts from the current colour, one shade lighter and one darker.
    if (gOn.checked && C.normStops(g.stops).length < 2) {
      const [h, s, l] = C.rgbToHsl(C.hexToRgb(hex.value) ?? [128, 128, 128]);
      gSel = 0;
      setGradient({ on: true, stops: [
        { c: C.rgbToHex(C.hslToRgb([h, s, Math.min(90, l + 25)])), p: 0 },
        { c: C.rgbToHex(C.hslToRgb([h, s, Math.max(10, l - 25)])), p: 100 },
      ] });
    } else setGradient({ on: gOn.checked });
    syncColorTarget();
  });
  gAngle.addEventListener("change", () => {
    const a = ((Math.round(+gAngle.value || 0) % 360) + 360) % 360;
    showAngle(a);
    setGradient({ angle: a }, false);
  });
  const dialMove = e => {
    const r = gDial.getBoundingClientRect();
    const a = C.angleFromPoint(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, e.shiftKey ? 15 : 1);
    showAngle(a);
    setGradient({ angle: a }, false);
  };
  gDial.addEventListener("pointerdown", e => { gDial.setPointerCapture(e.pointerId); dialMove(e); });
  gDial.addEventListener("pointermove", e => gDial.hasPointerCapture(e.pointerId) && dialMove(e));
  const gBody = el("div", { className: "zcp-gradient-body" },
    field("Angle", gDial, gAngle, gAngleOut),
    el("div", { className: "zcp-geditor" }, gBar, gTrack));

  // ---- layout: replaces Zen's swatch row, wavy slider and grain dial ----
  const root = el("div", { id: "zcp-root" },
    section("Color",
      sv, field("Hue", hue), field("Hex", swatch, hex),
      // Gradient toggle: switching it on unfolds its controls in this card.
      field("Gradient", gOn),
      gBody),
    el("details", { className: "zcp-section zcp-collapsible" },
      el("summary", { className: "zcp-title", text: "Effects" }),
      field("Opacity", opacity, opacityOut),
      field("Grain", grain, grainOut)));
  const colorTitle = root.querySelector(".zcp-title");
  P.panel.setAttribute("zcp", "true");
  ($("PanelUI-zen-gradient-colors-wrapper") ?? $("PanelUI-zen-gradient-generator-color-pages-wrapper"))?.after(root);

  P.panel.addEventListener("popupshown", () => {
    selected = null;
    gSel = 0;
    showOpacity();
    grain.value = Math.round((P.currentTexture ?? 0) * 100);
    grainOut.textContent = `${grain.value}%`;
    drawGradient();
    syncColorTarget();
  });
})();
