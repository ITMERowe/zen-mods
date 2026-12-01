// Colour picker and category card grid for SponsorBlock's settings page. Runs as a frame script inside that page only
// (loaded by color-picker.uc.js). It has browser privileges there, so it only touches the page's DOM:
// it replaces the system colour dialog with a popover and writes the chosen value into SponsorBlock's
// own <input type="color">, which saves it exactly as before.
(() => {
  "use strict";

  const PRESETS = ["#00d400", "#ffff00", "#ff9900", "#ff1684", "#cc00ff", "#7300ff",
                   "#0202ed", "#008fd6", "#00ffff", "#008a5c", "#007800", "#ffffff"];

  const hexToHsv = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: h * 60, s: max ? d / max : 0, v: max };
  };
  const hsvToHex = ({ h, s, v }) => "#" + [5, 3, 1].map(n => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, "0");
  }).join("");
  // "#abc", "abc" or "#aabbcc" become "#aabbcc"; anything else is null.
  const parseHex = text => {
    const m = String(text).trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) return null;
    const x = m[1].length === 3 ? [...m[1]].map(c => c + c).join("") : m[1];
    return "#" + x.toLowerCase();
  };
  const clamp = n => Math.min(1, Math.max(0, n));

  const install = () => {
    const win = content;
    const doc = win?.document;
    if (!doc?.body?.classList.contains("sponsorBlockPageBody") || doc.documentElement.hasAttribute("sbx-picker")) return;
    doc.documentElement.setAttribute("sbx-picker", "true");

    // --- Category card grid ---------------------------------------------------------------------
    // A category is several table rows (settings, description, sometimes extras). Only attributes and
    // grid positions are set on them; nothing is moved, so SponsorBlock's own rendering is unaffected.
    const arrange = () => {
      for (const body of doc.querySelectorAll(".categoryChooserTable > tbody")) {
        const cards = [];
        for (const row of body.children) {
          if (row.classList.contains("categoryTableHeader")) continue;
          const starts = row.classList.contains("categoryTableElement") && row.querySelector(":scope > .categoryTableLabel");
          if (starts) cards.push([row]);
          else cards.at(-1)?.push(row);
        }
        // Each line of cards shares as many grid lines as its tallest card needs.
        const columns = win.matchMedia("(min-width: 1180px)").matches ? 3 : 2; // same breakpoint as content.css
        let line = 1;
        for (let i = 0; i < cards.length; i += columns) {
          const across = cards.slice(i, i + columns);
          const height = Math.max(...across.map(card => card.length));
          across.forEach((card, column) => card.forEach((row, n) => {
            const last = n === card.length - 1;
            const area = `${line + n} / ${column + 1} / ${last ? line + height : line + n + 1} / ${column + 2}`;
            if (row.style.gridArea !== area) row.style.gridArea = area;
            const part = n === 0 ? (last ? "only" : "first") : last ? "last" : "middle";
            if (row.getAttribute("data-sbx-card") !== part) row.setAttribute("data-sbx-card", part);
          }));
          line += height;
        }
        // A category set to Disable steps back; red then marks what is on.
        for (const card of cards) {
          const choice = card[0].querySelector(".skipOption select");
          const off = !!choice && /^disabled?$/i.test((choice.value || "").trim()) ||
            !!choice && /^disabled?$/i.test(choice.options?.[choice.selectedIndex]?.textContent.trim() ?? "");
          for (const row of card) if (row.hasAttribute("data-sbx-off") !== off) row.toggleAttribute("data-sbx-off", off);
        }
        if (cards.length) body.parentElement.setAttribute("data-sbx-grid", "true");
      }
      // Switches have no name of their own: give each the text of its row. Mark data-destroying buttons.
      for (const box of doc.querySelectorAll('.switch input[type="checkbox"]:not([aria-label])')) {
        const row = box.closest(".switch-container") ?? box.closest("[data-type]");
        const name = row?.querySelector(".switch-label, .optionLabel")?.textContent.trim() || row?.textContent.trim();
        if (name) box.setAttribute("aria-label", name.slice(0, 120));
      }
      for (const button of doc.querySelectorAll(".option-button")) {
        const danger = /^\s*(clear|reset|delete|remove)\b/i.test(button.textContent);
        if (button.hasAttribute("data-sbx-danger") !== danger) button.toggleAttribute("data-sbx-danger", danger);
      }
      // The column headings are gone in the grid, so each colour circle says what it is.
      for (const [cell, name] of [[".colorOption", "Seek bar color"], [".previewColorOption", "Unsubmitted color"]]) {
        for (const input of doc.querySelectorAll(`td${cell} input[type="color"]`)) {
          if (input.title !== name) {
            input.title = name;
            input.setAttribute("aria-label", `${input.closest("tr")?.querySelector(".categoryTableLabel")?.textContent ?? ""} ${name}`.trim());
          }
        }
      }
    };
    let queued = false;
    new win.MutationObserver(() => {
      if (queued) return;
      queued = true;
      win.requestAnimationFrame(() => { queued = false; arrange(); });
    }).observe(doc.body, { childList: true, subtree: true });
    win.addEventListener("resize", arrange);
    doc.addEventListener("change", () => win.setTimeout(arrange, 50), true);
    arrange();

    let open = null; // { input, box, hsv, start, saved }

    const make = (tag, attrs = {}, parent) => {
      const el = doc.createElement(tag);
      for (const [name, value] of Object.entries(attrs)) {
        if (name === "text") el.textContent = value;
        else el.setAttribute(name, value);
      }
      parent?.appendChild(el);
      return el;
    };

    // Writes the colour into SponsorBlock's input and lets its own handler save it.
    const commit = () => {
      if (!open || !open.input.isConnected) return;
      const hex = hsvToHex(open.hsv);
      if (hex === open.saved) return;
      open.saved = hex;
      open.input.value = hex;
      for (const type of ["input", "change"]) open.input.dispatchEvent(new win.Event(type, { bubbles: true }));
    };

    const paint = ({ keepText = false } = {}) => {
      const { hsv, parts } = open;
      const hex = hsvToHex(hsv);
      parts.area.style.setProperty("--sbx-hue", `hsl(${hsv.h} 100% 50%)`);
      parts.thumb.style.left = `${hsv.s * 100}%`;
      parts.thumb.style.top = `${(1 - hsv.v) * 100}%`;
      parts.thumb.style.background = hex;
      parts.hue.value = Math.round(hsv.h);
      parts.now.style.background = hex;
      if (!keepText) parts.hex.value = hex;
      parts.hex.removeAttribute("aria-invalid");
      parts.area.setAttribute("aria-valuetext", `Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`);
    };

    const setColor = (hex, options) => {
      open.hsv = hexToHsv(hex);
      paint(options);
    };

    const close = ({ undo = false, refocus = true } = {}) => {
      if (!open) return;
      if (undo) open.hsv = hexToHsv(open.start);
      commit();
      const { box, input } = open;
      open = null;
      box.remove();
      if (refocus && input.isConnected) input.focus();
    };

    const place = () => {
      const r = open.input.getBoundingClientRect();
      const b = open.box.getBoundingClientRect();
      const left = Math.max(8, Math.min(r.left + r.width / 2 - b.width / 2, win.innerWidth - b.width - 8));
      const below = r.bottom + 8;
      const top = below + b.height <= win.innerHeight - 8 ? below : Math.max(8, r.top - b.height - 8);
      open.box.style.left = `${left}px`;
      open.box.style.top = `${top}px`;
    };

    const show = input => {
      close({ refocus: false });
      const start = parseHex(input.value) || "#000000";
      const row = input.closest("tr")?.querySelector(".categoryTableLabel")?.textContent?.trim();
      const kind = input.closest(".previewColorOption") ? "Unsubmitted color" : "Seek bar color";
      const title = row ? `${row}: ${kind.toLowerCase()}` : "Pick a color";

      const box = make("div", { class: "sbx-picker", role: "dialog", "aria-label": title }, doc.body);
      make("div", { class: "sbx-title", text: title }, box);
      const area = make("div", { class: "sbx-area", tabindex: "0", role: "slider", "aria-label": "Saturation and brightness. Use arrow keys." }, box);
      const thumb = make("div", { class: "sbx-thumb" }, area);
      const hue = make("input", { class: "sbx-hue", type: "range", min: "0", max: "359", "aria-label": "Hue" }, box);
      const row2 = make("div", { class: "sbx-row" }, box);
      const was = make("button", { class: "sbx-was", type: "button", title: "Back to the color you started with", "aria-label": "Back to the color you started with" }, row2);
      was.style.background = start;
      const now = make("span", { class: "sbx-now" }, row2);
      const hex = make("input", { class: "sbx-hex", type: "text", maxlength: "7", spellcheck: "false", "aria-label": "Hex color code" }, row2);
      const presets = make("div", { class: "sbx-presets" }, box);
      for (const color of PRESETS) {
        const swatch = make("button", { type: "button", title: color, "aria-label": color }, presets);
        swatch.style.background = color;
        swatch.addEventListener("click", () => { setColor(color); commit(); });
      }
      const actions = make("div", { class: "sbx-actions" }, box);
      const undo = make("button", { type: "button", class: "sbx-undo", text: "Undo" }, actions);
      const ok = make("button", { type: "button", class: "sbx-done", text: "Done" }, actions);

      open = { input, box, start, saved: start, hsv: hexToHsv(start), parts: { area, thumb, hue, now, hex } };
      paint();
      place();
      area.focus();

      const drag = event => {
        const r = area.getBoundingClientRect();
        open.hsv.s = clamp((event.clientX - r.left) / r.width);
        open.hsv.v = 1 - clamp((event.clientY - r.top) / r.height);
        paint();
      };
      area.addEventListener("pointerdown", event => {
        event.preventDefault();
        area.focus();
        area.setPointerCapture(event.pointerId);
        drag(event);
      });
      area.addEventListener("pointermove", event => {
        if (area.hasPointerCapture(event.pointerId)) drag(event);
      });
      area.addEventListener("pointerup", () => commit()); // save once, when the drag ends
      area.addEventListener("keydown", event => {
        const step = event.shiftKey ? 0.1 : 0.02;
        const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[event.key];
        if (!move) return;
        event.preventDefault();
        open.hsv.s = clamp(open.hsv.s + move[0]);
        open.hsv.v = clamp(open.hsv.v + move[1]);
        paint();
        commit();
      });
      hue.addEventListener("input", () => { open.hsv.h = Number(hue.value); paint(); });
      hue.addEventListener("change", () => commit());
      hex.addEventListener("input", () => {
        const value = parseHex(hex.value);
        // While typing, only a full six-digit code applies; three digits wait for Enter.
        if (value && hex.value.replace("#", "").length === 6) setColor(value, { keepText: true });
        else hex.setAttribute("aria-invalid", String(!value));
      });
      hex.addEventListener("change", () => {
        const value = parseHex(hex.value);
        if (value) { setColor(value); commit(); }
        else paint();
      });
      was.addEventListener("click", () => { setColor(open.start); commit(); });
      undo.addEventListener("click", () => close({ undo: true }));
      ok.addEventListener("click", () => close());
    };

    // Capture phase: runs before the page, and cancelling the click stops the system colour dialog.
    doc.addEventListener("click", event => {
      const input = event.target.closest?.('input[type="color"]');
      if (input && !input.disabled) {
        event.preventDefault();
        event.stopPropagation();
        show(input);
      } else if (open && !open.box.contains(event.target)) {
        close({ refocus: false });
      }
    }, true);
    doc.addEventListener("keydown", event => {
      if (open && event.key === "Escape") {
        event.preventDefault();
        close({ undo: true });
      }
    }, true);
    doc.getElementById("options")?.addEventListener("scroll", () => open && place(), { passive: true });
    win.addEventListener("resize", () => open && place());
    win.addEventListener("hashchange", () => close({ refocus: false }));
    doc.addEventListener("click", event => {
      if (event.target.closest?.(".tab-heading")) close({ refocus: false });
    });
  };

  if (content.document.readyState === "loading") {
    content.addEventListener("DOMContentLoaded", install, { once: true });
  } else {
    install();
  }
})();
