// Zen Logo Menu: moves the main menu button (the three dots) to the left of the sidebar toggle.
// chrome.css gives it the Zen logo. CSS cannot move a button between toolbars, hence this script.
// The button itself is moved, so the menu, its shortcuts and its update badge keep working.
(() => {
  const ID = "PanelUI-menu-button";
  const place = () => {
    const menu = document.getElementById(ID);
    const toggle = document.getElementById("zen-toggle-compact-mode");
    if (!menu || !toggle) return;
    // Customise mode wraps both buttons, and a narrow sidebar moves the toggle into the overflow panel: wait.
    if ([menu, toggle].some(el => el.closest("toolbarpaletteitem, #widget-overflow-list"))) return;
    menu.setAttribute("overflows", "false"); // the main menu must not vanish when the sidebar is narrow
    menu.setAttribute("skipintoolbarset", "true"); // keeps it out of the saved toolbar layout
    if (toggle.previousElementSibling !== menu) toggle.before(menu);
    menu.setAttribute("zlm-moved", "true");
  };
  const safely = () => {
    try {
      place();
    } catch (err) {
      console.error("[zen-logo-menu]", err);
    }
  };
  // The menu opens with its right edge under the button, which suited the right-hand corner. On the left
  // it must start at the button's left edge. The menu is built on first use, so patch it then.
  const alignMenu = () => {
    const panel = window.PanelUI?.panel;
    if (!panel || panel._zlmAligned) return;
    panel._zlmAligned = true;
    const open = panel.openPopup;
    panel.openPopup = function (anchor, options, ...rest) {
      if (anchor?.closest?.("#" + ID + "[zlm-moved]")) {
        options = { ...(typeof options === "object" ? options : {}), position: "bottomleft topleft" };
      }
      return open.call(this, anchor, options, ...rest);
    };
  };
  if (typeof window.PanelUI?.ensureReady === "function") {
    const ready = PanelUI.ensureReady;
    PanelUI.ensureReady = async function (...args) {
      const result = await ready.apply(this, args);
      try {
        alignMenu();
      } catch (err) {
        console.error("[zen-logo-menu]", err);
      }
      return result;
    };
  }

  safely();
  // Zen rearranges its toolbars after start-up, after customising and when the sidebar layout changes.
  window.addEventListener("aftercustomization", safely);
  const toolbars = document.getElementById("navigator-toolbox")?.parentElement || document.documentElement;
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      safely();
    });
  }).observe(document.getElementById("zen-sidebar-top-buttons") || toolbars, { childList: true, subtree: true });
  setTimeout(safely, 1500);
})();
