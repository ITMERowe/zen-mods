// Zen Shorts Scroll. Everything hangs on the playing Short's timeupdate (about 4 times a second), so YouTube
// switching pages or redrawing its buttons needs no extra handling.

const KEY = "zen-shorts-scroll"; // in youtube.com's localStorage
const SVG = "http://www.w3.org/2000/svg";

// Shorts loop: the same video (same src) was in its last second and is now back in its first.
export const wrapped = (before, now) =>
  before?.src === now.src && before.time > now.duration - 1 && now.time < 1 && before.time - now.time > now.duration / 2;

export class ZenShortsScrollChild extends JSWindowActorChild {
  handleEvent({ target: video }) {
    const doc = this.document;
    if (!doc.location.pathname.startsWith("/shorts/") || !video.closest?.("#shorts-player")) return;
    const on = this.contentWindow.localStorage.getItem(KEY) === "on";
    this.showButton(doc, on);
    const now = { src: video.src, time: video.currentTime, duration: video.duration };
    const ended = wrapped(this.before, now);
    this.before = now;
    if (on && ended && !this.busy(doc)) doc.querySelector("#navigation-button-down button")?.click();
  }

  // Typing anywhere, or a side panel (comments, description) is open: the Short loops instead.
  busy(doc) {
    return (
      doc.activeElement?.matches("input, textarea, [contenteditable]:not([contenteditable=false])") ||
      doc.querySelector('ytd-shorts [visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]')
    );
  }

  showButton(doc, on) {
    const bar = doc.querySelector("ytd-shorts reel-action-bar-view-model");
    if (!bar) return;
    let button = bar.querySelector(`.${KEY}`);
    if (!button) {
      const like = bar.querySelector("button");
      if (!like) return; // YouTube is still drawing the bar
      const label = doc.createElement("label");
      label.className = like.closest("label")?.className ?? "";
      label.style.paddingBottom = "8px"; // the gap YouTube keeps under each button
      button = doc.createElement("button");
      button.className = `${like.className} ${KEY}`; // YouTube's own look
      button.title = "Auto-scroll: go to the next Short when this one ends";
      button.setAttribute("aria-label", "Auto-scroll");
      const svg = doc.createElementNS(SVG, "svg");
      for (const [name, value] of Object.entries({ viewBox: "0 0 24 24", width: 24, height: 24, fill: "currentColor", "aria-hidden": true }))
        svg.setAttribute(name, value);
      const path = doc.createElementNS(SVG, "path");
      path.setAttribute("d", "M18 6.4 16.6 5 12 9.6 7.4 5 6 6.4l6 6zm0 6.6-1.4-1.4-4.6 4.6-4.6-4.6L6 13l6 6z");
      svg.style.flexShrink = 0;
      svg.append(path);
      button.append(svg);
      const text = doc.createElement("div");
      text.className = "ytSpecButtonShapeWithLabelLabel";
      text.textContent = "Auto";
      label.append(button, text);
      bar.prepend(label); // on top: YouTube adds its own buttons at the end
      button.addEventListener("click", () => {
        const next = button.getAttribute("aria-pressed") !== "true";
        doc.defaultView.localStorage.setItem(KEY, next ? "on" : "off");
        this.paint(button, next);
      });
    }
    // every time, so a switch in another tab shows here too
    this.paint(button, on);
  }

  paint(button, on) {
    if (button.getAttribute("aria-pressed") === String(on)) return;
    button.setAttribute("aria-pressed", on);
    button.style.background = on ? "var(--yt-sys-color-baseline--text-primary)" : "";
    button.style.color = on ? "var(--yt-sys-color-baseline--text-primary-inverse)" : "";
  }
}

// The browser side takes no requests from pages.
export class ZenShortsScrollParent extends JSWindowActorParent {
  receiveMessage() {
    return null;
  }
}
