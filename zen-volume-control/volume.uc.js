// Zen Volume Control: a toolbar button with a small panel, styled like the right-click menus, that sets
// the volume (-32 to +32 dB), mono, normalize and mute of the current tab only.
(() => {
  "use strict";
  // Sine can run this before the window is ready, and then runs it again once it is.
  if (document.readyState !== "complete") return;
  const BASE = "chrome://sine/content/zen-volume-control/";
  const fail = err => console.error("[zen-volume-control]", err);

  // The actors are registered once for the whole browser; later windows find them there already.
  try {
    ChromeUtils.registerWindowActor("ZenVolume", {
      parent: { esModuleURI: BASE + "VolumeParent.sys.mjs" },
      child: {
        esModuleURI: BASE + "VolumeChild.sys.mjs",
        events: { play: { capture: true }, playing: { capture: true }, loadeddata: { capture: true }, pageshow: { createActor: false } },
      },
      // Web page processes are untrusted. The browser side accepts one request, "what is this tab's
      // volume", and answers only with that, so it is safe to expose to them.
      safeForUntrustedWebProcess: true,
      allFrames: true,
      matches: ["http://*/*", "https://*/*"],
      messageManagerGroups: ["browsers"],
    });
  } catch (err) {
    if (err.name !== "NotSupportedError") fail(err);
  }
  const { tabs, settingForTab } = ChromeUtils.importESModule(BASE + "VolumeParent.sys.mjs");
  const { MIN_DB, MAX_DB, clean, isNeutral } = ChromeUtils.importESModule(BASE + "rules.sys.mjs");

  const current = () => settingForTab(gBrowser.selectedBrowser.browserId);
  const onWebPage = () => /^https?$/.test(gBrowser.selectedBrowser.currentURI.scheme);

  // Asks every frame of one tab; frames the actor does not cover (browser pages) are skipped.
  const ask = async (browser, name, data) => {
    const replies = [];
    const walk = async context => {
      try {
        const actor = context.currentWindowGlobal?.getActor("ZenVolume");
        const reply = actor && (await actor.sendQuery(name, data));
        if (reply != null) replies.push(reply);
      } catch {}
      await Promise.all(context.children.map(walk));
    };
    await walk(browser.browsingContext);
    return replies;
  };

  // Sends the setting to every frame of one tab.
  const push = async (browser, state) => {
    const total = { media: 0, limited: 0 };
    for (const report of await ask(browser, "ZenVolume:Set", state)) {
      total.media += report.media;
      total.limited += report.limited;
    }
    return total;
  };

  // ---- The panel -----------------------------------------------------------------------------------
  const ID = "zvc-button";
  if (document.getElementById(ID)) return;
  const html = (tag, props = {}, ...children) => {
    const el = document.createElementNS("http://www.w3.org/1999/xhtml", tag);
    for (const [key, value] of Object.entries(props)) el.setAttribute(key, value);
    el.append(...children);
    return el;
  };

  const panel = document.createXULElement("panel");
  panel.id = "zvc-panel";
  panel.setAttribute("type", "arrow");
  const button_ = (className, text, label) => {
    const el = html("button", { type: "button", class: className }, text);
    if (label) el.setAttribute("aria-label", label);
    return el;
  };
  // A menu row with its on/off switch at the right.
  const toggle = label => {
    const el = button_("zvc-row zvc-toggle", "");
    el.setAttribute("role", "switch");
    el.append(html("span", {}, label), html("span", { class: "zvc-track", "aria-hidden": "true" }));
    return el;
  };
  const separator = () => html("div", { class: "zvc-sep", role: "separator" });

  const slider = html("input", { id: "zvc-slider", type: "range", min: String(MIN_DB), max: String(MAX_DB), step: "1", "aria-label": "Volume of this tab, in decibels" });
  const readout = button_("zvc-db", "", "Reset volume to 0 decibels");
  readout.title = "Click to reset to 0 dB";
  const number = html("span", {}, "0");
  readout.append(number, " dB");
  const note = html("div", { class: "zvc-note", role: "status" });
  const mute = toggle("Mute tab");
  const normalize = toggle("Normalize");
  const mono = toggle("Mono");
  const main = html("div", { class: "zvc-view" },
    html("div", { class: "zvc-head" }, html("span", { class: "zvc-title" }, "Tab Volume"), readout),
    slider, note, separator(),
    mute, normalize, mono);
  panel.append(html("div", { class: "zvc-body" }, main));
  document.getElementById("mainPopupSet").append(panel);

  const button = document.createXULElement("toolbarbutton");
  button.id = ID;
  button.className = "toolbarbutton-1";
  button.setAttribute("label", "Tab volume");
  button.setAttribute("tooltiptext", "Tab volume");
  button.setAttribute("badged", "true"); // read only once, when the button is first put in the page

  const say = report => {
    note.textContent = !onWebPage()
      ? "Volume control works on web pages only."
      : !report
        ? ""
        : !report.media
          ? "No audio or video found yet. The setting applies when it starts."
          : report.limited === report.media && (current().db > 0 || current().mono || current().normalize)
            ? "This player can only be made quieter."
            : "";
  };

  const signed = db => (db > 0 ? "+" : "") + db;

  // The toolbar button: the level as a badge, and a dot for each switch that is on.
  const describe = () => {
    const state = current();
    const muted = !!gBrowser.selectedTab.muted;
    if (muted || !isNeutral(state)) button.setAttribute("badge", signed(state.db));
    else button.removeAttribute("badge");
    button.toggleAttribute("zvc-mute", muted);
    button.toggleAttribute("zvc-normalize", state.normalize);
    button.toggleAttribute("zvc-mono", state.mono);
    button.setAttribute("tooltiptext", [
      `Tab volume: ${signed(state.db)} dB`,
      muted && "Muted",
      state.normalize && "Normalize on",
      state.mono && "Mono",
    ].filter(Boolean).join(" · "));
  };

  const render = () => {
    describe();
    const state = current();
    slider.value = state.db;
    slider.style.setProperty("--zvc-fill", ((state.db - MIN_DB) / (MAX_DB - MIN_DB)) * 100 + "%");
    number.textContent = signed(state.db);
    mute.setAttribute("aria-checked", String(!!gBrowser.selectedTab.muted));
    normalize.setAttribute("aria-checked", String(state.normalize));
    mono.setAttribute("aria-checked", String(state.mono));
    slider.disabled = readout.disabled = normalize.disabled = mono.disabled = !onWebPage();
  };

  // Changes this tab only. The setting stays with the tab as you browse in it.
  const change = async patch => {
    if (!onWebPage()) return;
    const browser = gBrowser.selectedBrowser;
    const state = clean({ ...current(), ...patch });
    if (isNeutral(state)) tabs.delete(browser.browserId);
    else tabs.set(browser.browserId, state);
    render();
    const report = await push(browser, state);
    if (browser === gBrowser.selectedBrowser) say(report);
  };

  slider.addEventListener("input", () => change({ db: Number(slider.value) }).catch(fail));
  readout.addEventListener("click", () => change({ db: 0 }).catch(fail));
  slider.addEventListener("dblclick", () => change({ db: 0 }).catch(fail));
  mono.addEventListener("click", () => change({ mono: !current().mono }).catch(fail));
  normalize.addEventListener("click", () => change({ normalize: !current().normalize }).catch(fail));
  mute.addEventListener("click", () => gBrowser.selectedTab.toggleMuteAudio());
  // Also when the tab is muted elsewhere: its speaker icon, the tab menu, a shortcut.
  gBrowser.tabContainer.addEventListener("TabAttrModified", event => {
    if (event.target === gBrowser.selectedTab && event.detail.changed.includes("muted")) render();
  });
  const open = anchor => {
    say(null);
    render();
    panel.openPopup(anchor, "bottomright topright", 0, 4);
  };
  button.addEventListener("command", () => open(button));
  // The scroll wheel over the button changes the volume too.
  button.addEventListener("wheel", event => {
    event.preventDefault();
    if (!event.deltaY) return; // a sideways swipe is not a volume change
    change({ db: current().db + (event.deltaY < 0 ? 1 : -1) }).catch(fail);
  }, { passive: false });

  gBrowser.tabContainer.addEventListener("TabSelect", () => {
    if (panel.state === "open") panel.hidePopup();
    describe();
  });
  const progress = { onLocationChange: browser => browser === gBrowser.selectedBrowser && describe() };
  gBrowser.addTabsProgressListener(progress);
  window.addEventListener("unload", () => gBrowser.removeTabsProgressListener(progress), { once: true });
  // A tab dragged to another window closes here but lives on there with the same browserId: keep its setting.
  gBrowser.tabContainer.addEventListener("TabClose", event => {
    if (!event.detail?.adoptedBy) tabs.delete(event.target.linkedBrowser?.browserId);
  });
  describe();

  // Toolbar order: volume, picture-in-picture, split view. Split Controls adds the other two, and may do
  // so after this script, so the place is checked again shortly after start-up.
  const toolbar = document.getElementById("nav-bar-customization-target");
  const place = () => {
    const next = document.getElementById("zen-pip-button") || document.getElementById("zen-split-menu-button");
    if (next?.parentElement === toolbar) {
      if (button.nextElementSibling !== next) next.before(button);
    } else if (!button.isConnected) {
      toolbar?.append(button);
    }
  };
  place();
  for (const delay of [500, 2000]) setTimeout(place, delay);

  // For Split Controls: each pane's bar has a volume button. It selects its pane, then calls this.
  window.zenVolumeControl = { open };
  document.documentElement.setAttribute("zvc", "true");
})();
