// Center Bar: makes Zen open its address bar as the floating bar every time, including when the toolbar
// field is clicked (by default Zen opens it in place then). chrome.css puts the floating bar in the middle.
// Only the default value is set: your own about:config choice still wins, and it is gone once the mod is
// disabled and Zen restarted.
(() => {
  try {
    Services.prefs.getDefaultBranch("").setStringPref("zen.urlbar.behavior", "float");
  } catch (err) {
    console.error("[zen-center-bar]", err);
  }
})();

// The toolbar's address, as in Arc: copy link, the short site name, site controls. Only the name gets a
// background, and only while hovered or while the centre bar is open. Zen's own field stays underneath,
// unseen (chrome.css), because Zen moves it to the middle of the window when you edit.
(() => {
  const host = document.getElementById("urlbar-container");
  if (!host || document.getElementById("zcb-top") || !window.gURLBar) return;
  const fail = err => console.error("[zen-center-bar]", err);
  const make = (tag, className, label) => {
    const el = document.createElementNS("http://www.w3.org/1999/xhtml", tag);
    el.className = className;
    if (label) {
      el.type = "button";
      el.title = label;
      el.setAttribute("aria-label", label);
    }
    return el;
  };
  const row = make("div", "zcb-row");
  row.id = "zcb-top";
  const copy = make("button", "zcb-icon zcb-copy", "Copy link");
  const name = make("button", "zcb-name", "Edit address");
  const site = make("button", "zcb-icon zcb-site", "Site controls");
  row.append(copy, name, site);
  host.append(row);

  const BLANK = /^(about:(blank|newtab|home|privatebrowsing)|chrome:\/\/browser\/content\/blanktab\.html)/;
  const update = () => {
    let uri = gBrowser.selectedBrowser.currentURI;
    const blank = BLANK.test(uri.spec) || gBrowser.selectedTab.hasAttribute("zen-empty-tab");
    // A blob page belongs to the site inside its address: name and judge that one.
    if (uri.schemeIs("blob")) {
      try {
        uri = Services.io.newURI(uri.pathQueryRef);
      } catch {} // blob:null has no site: the address stays
    }
    let text = uri.spec;
    try {
      if (uri.host) text = uri.host.replace(/^www\./, "");
      // A long host is cut at the end and could show only a fake front part: show the real domain.
      text = Services.eTLD.getBaseDomain(uri);
    } catch {} // IP addresses and localhost have no base domain: the host stays
    // Zen's own warning sits in the hidden field, so say it here.
    const local = /^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(text);
    const { STATE_IS_BROKEN, STATE_CERT_USER_OVERRIDDEN } = Ci.nsIWebProgressListener;
    const unsafe =
      (uri.scheme === "http" && !local) ||
      gBrowser.selectedBrowser.securityUI?.state & (STATE_IS_BROKEN | STATE_CERT_USER_OVERRIDDEN);
    name.textContent = blank ? "Search or enter address" : (unsafe ? "Not secure \u00b7 " : "") + text;
    row.toggleAttribute("zcb-blank", blank);
  };

  name.addEventListener("click", () => {
    try {
      document.getElementById("Browser:OpenLocation").doCommand();
    } catch (err) {
      fail(err);
    }
  });
  copy.addEventListener("click", () => {
    Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(gBrowser.selectedBrowser.currentURI.spec);
    copy.setAttribute("zcb-done", "true"); // brief confirmation
    setTimeout(() => copy.removeAttribute("zcb-done"), 900);
  });
  // Zen's panel opens under its own button, which is hidden: park that button under ours while it is open.
  site.addEventListener("click", () => {
    try {
      const orig = document.getElementById("zen-site-data-icon-button");
      if (!orig) return;
      orig._zenRestore?.();
      const o = orig.getBoundingClientRect();
      const p = site.getBoundingClientRect();
      // Key shared with zen-split-controls, which parks the same button: the first save keeps the true original.
      orig._zenParkedStyle ??= [orig.style.position, orig.style.left, orig.style.top];
      let timer = 0;
      const restore = () => {
        clearTimeout(timer);
        window.removeEventListener("popuphidden", onHidden, true);
        if (!orig._zenParkedStyle) return;
        [orig.style.position, orig.style.left, orig.style.top] = orig._zenParkedStyle;
        orig._zenParkedStyle = null;
      };
      const onHidden = e => e.target.localName === "panel" && restore();
      orig.style.position = "relative";
      orig.style.left = `${p.left + p.width / 2 - (o.left + o.width / 2)}px`;
      orig.style.top = `${p.top + p.height / 2 - (o.top + o.height / 2)}px`;
      window.addEventListener("popuphidden", onHidden, true);
      orig._zenRestore = restore;
      timer = setTimeout(restore, 60000);
      orig.click();
    } catch (err) {
      fail(err);
    }
  });

  const refresh = () => {
    try {
      update();
    } catch (err) {
      fail(err);
    }
  };
  gBrowser.tabContainer.addEventListener("TabSelect", refresh);
  const onChange = browser => browser === gBrowser.selectedBrowser && refresh();
  const progress = { onLocationChange: onChange, onSecurityChange: onChange };
  gBrowser.addTabsProgressListener(progress);
  window.addEventListener("unload", () => gBrowser.removeTabsProgressListener(progress), { once: true });
  refresh();

  // Zen puts the floating bar away at once, so what fades is an empty card left where it was.
  const field = document.getElementById("urlbar");
  const back = field?.querySelector(".urlbar-background");
  if (back) {
    let last = null; // its place and look, noted while it is up: they are gone once it closes
    const floating = () =>
      !document.documentElement.hasAttribute("zen-little-window-urlbar-only") && field.hasAttribute("open") && field.getAttribute("zen-floating-urlbar") === "true";
    const note = () => {
      if (!floating()) return;
      const look = getComputedStyle(back);
      const { left, top, width, height } = back.getBoundingClientRect();
      last = { left, top, width, height, radius: look.borderRadius, fill: look.backgroundColor, border: look.border };
    };
    const sizes = new ResizeObserver(note);
    sizes.observe(back);
    const state = new MutationObserver(() => {
      if (floating()) return requestAnimationFrame(note);
      if (!last || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const ghost = make("div", "zcb-ghost");
      ghost.style.cssText = `position: fixed; pointer-events: none; z-index: 2147483647;
        left: ${last.left}px; top: ${last.top}px; width: ${last.width}px; height: ${last.height}px;
        border-radius: ${last.radius}; background: ${last.fill}; border: ${last.border}`;
      last = null;
      document.documentElement.append(ghost);
      const unroll = [{ clipPath: "inset(0 0 100% 0 round 10px)" }, { clipPath: "inset(0 0 0 0 round 10px)" }];
      ghost.animate(unroll, { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)", direction: "reverse", fill: "forwards" }).onfinish =
        () => ghost.remove();
    });
    state.observe(field, { attributes: true, attributeFilter: ["open", "zen-floating-urlbar"] });
    window.addEventListener("unload", () => (sizes.disconnect(), state.disconnect()), { once: true });
  }
  document.documentElement.setAttribute("zcb-top", "true"); // the stylesheet hides Zen's field only now
})();

