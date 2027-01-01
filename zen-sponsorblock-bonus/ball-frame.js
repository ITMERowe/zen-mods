// SponsorBlock Bonus, on YouTube pages only (loaded by youtube-ball.uc.js).
//  1. The progress ball takes the segment's colour while playback is inside a SponsorBlock segment.
//  2. If the video has its own sponsor chapter ("Sponsor break", "Ad read"...) over a SponsorBlock
//     sponsor segment, the chapter wins: the green mark covers the chapter, and when SponsorBlock
//     skips, playback goes to the chapter's end.
// This is a frame script, so it has browser privileges. It reads the video position, YouTube's chapter
// list and SponsorBlock's progress-bar marks; it changes only those marks, the player's colour hint,
// and the video position right after a SponsorBlock skip. It sends nothing anywhere.
(() => {
  "use strict";

  // Chapter titles that mean "this is the ad". Anchored at the start, so a chapter merely mentioning
  // sponsors ("Sponsorship drama", "Is it sponsored?") does not count.
  const SPONSOR_TITLE = /^\W*(?:(?:a )?(?:word|message) from (?:our|today'?s|the) sponsors?|(?:our |today'?s |video )?sponsor(?:s|ed segment| segment| break| spot| message| read)?|sponsored by|ad[ -]?(?:read|break)|paid promotion)\b(?![-'])/i;
  const MAX_CHAPTER = 6 * 60; // a longer "sponsor" chapter is probably the video's real subject

  const find = (object, key, depth = 0) => {
    if (!object || typeof object !== "object" || depth > 10) return null;
    if (object[key]) return object[key];
    for (const name of Object.keys(object)) {
      const hit = find(object[name], key, depth + 1);
      if (hit) return hit;
    }
    return null;
  };

  // YouTube's chapter list for the video now showing, from the page's own data. That data belongs to the
  // page, so only strings and numbers are taken from it. Returns [] when there are no chapters (yet).
  const readChapters = doc => {
    try {
      const id = new content.URL(doc.location.href).searchParams.get("v");
      for (const selector of ["ytd-watch-flexy", "ytd-app"]) {
        const data = doc.querySelector(selector)?.wrappedJSObject?.data;
        const response = data?.response ?? data;
        // After switching videos the old data can linger: only accept data for this video.
        if (!response || String(response.currentVideoEndpoint?.watchEndpoint?.videoId) !== id) continue;
        const bar = find(response.playerOverlays, "multiMarkersPlayerBarRenderer");
        const markers = bar?.markersMap;
        for (let i = 0; i < Number(markers?.length ?? 0); i++) {
          const list = markers[i].value?.chapters;
          if (!list?.length) continue;
          const chapters = [];
          for (let j = 0; j < Number(list.length); j++) {
            const c = list[j].chapterRenderer;
            chapters.push({ title: String(c?.title?.simpleText ?? ""), start: Number(c?.timeRangeStartMillis) / 1000 });
          }
          return chapters;
        }
      }
    } catch (err) {
      content.console.debug("[sponsorblock-bonus] chapters unavailable", String(err));
    }
    return [];
  };

  // The sponsor chapters, as { start, end } in seconds. Cached per video; retried while empty, because
  // YouTube fills its data after playback starts.
  let cache = { key: "", at: 0, spans: [] };
  const sponsorChapters = video => {
    const doc = video.ownerDocument;
    const key = doc.location.href.split("&")[0] + "|" + Math.round(video.duration);
    const now = Date.now();
    if (cache.key === key && (cache.found || now - cache.at < 3000)) return cache.spans;
    const chapters = readChapters(doc);
    const spans = chapters
      .map((c, index) => ({ index, count: chapters.length, title: c.title, start: c.start, end: chapters[index + 1]?.start ?? video.duration }))
      .filter(c => SPONSOR_TITLE.test(c.title) && c.end > c.start && c.end - c.start <= MAX_CHAPTER);
    cache = { key, at: now, spans, found: chapters.length > 0 };
    return spans;
  };

  // Stretches SponsorBlock's sponsor marks onto a matching chapter, remembering SponsorBlock's own range.
  const followChapters = (video, player) => {
    const spans = sponsorChapters(video);
    const percent = seconds => (seconds / video.duration) * 100;
    for (const mark of player.querySelectorAll('#previewbar > li.previewbar[sponsorblock-category="sponsor"]')) {
      // If the mark no longer says what this script wrote, SponsorBlock (re)drew it: take its values.
      if (mark.dataset.sbxSet !== mark.style.left + "|" + mark.style.right) {
        mark.dataset.sbxStart = (parseFloat(mark.style.left) / 100) * video.duration;
        mark.dataset.sbxEnd = ((100 - parseFloat(mark.style.right)) / 100) * video.duration;
        delete mark.dataset.sbxChapterEnd;
        delete mark.dataset.sbxChapter;
      }
      const start = Number(mark.dataset.sbxStart);
      const end = Number(mark.dataset.sbxEnd);
      // Same ad: the two ranges share at least half of the shorter one.
      const span = spans.find(c => Math.min(end, c.end) - Math.max(start, c.start) >= 0.5 * Math.min(end - start, c.end - c.start));
      if (!span) continue;
      mark.dataset.sbxChapterEnd = span.end;
      mark.dataset.sbxChapter = span.index;
      mark.dataset.sbxChapters = span.count;
      const left = percent(span.start) + "%";
      const right = 100 - percent(span.end) + "%";
      if (mark.style.left !== left || mark.style.right !== right) {
        mark.style.left = left;
        mark.style.right = right;
      }
      mark.dataset.sbxSet = mark.style.left + "|" + mark.style.right;
    }
  };

  // YouTube resizes each chapter's piece of the bar separately (thin when idle, thicker on hover,
  // thickest for the hovered chapter), and SponsorBlock's single overlay cannot follow that. So the
  // segment colours are painted inside each piece, and SponsorBlock's marks are hidden but kept as data.
  const paintBar = player => {
    const bar = player.querySelector(".ytp-progress-bar")?.getBoundingClientRect();
    if (!bar?.width) return;
    const pieces = [...player.querySelectorAll(".ytp-progress-bar .ytp-chapter-hover-container")]
      .map(piece => ({ list: piece.querySelector(".ytp-progress-list"), box: piece.getBoundingClientRect() }))
      .filter(piece => piece.list && piece.box.width);
    const marks = [...player.querySelectorAll("#previewbar > li.previewbar")].map(mark => {
      // A mark that follows a chapter takes that chapter's exact piece, gaps included.
      const own = Number(mark.dataset.sbxChapters) === pieces.length && mark.dataset.sbxChapter !== undefined
        ? pieces[Number(mark.dataset.sbxChapter)]?.box : null;
      const from = own ? own.left - bar.left : (parseFloat(mark.style.left) / 100) * bar.width;
      const to = own ? own.right - bar.left : (1 - parseFloat(mark.style.right) / 100) * bar.width;
      return { from, to: Math.max(to, from + 3), color: content.getComputedStyle(mark).backgroundColor };
    });
    let painted = false;
    for (const { list, box } of pieces) {
      const left = box.left - bar.left;
      const layers = [];
      for (const mark of marks) {
        const a = ((Math.max(mark.from, left) - left) / box.width) * 100;
        const b = ((Math.min(mark.to, left + box.width) - left) / box.width) * 100;
        // Later marks are SponsorBlock's top ones; the first background layer is the top one.
        if (b - a > 0.05) layers.unshift(`linear-gradient(90deg, transparent ${a}%, ${mark.color} ${a}% ${b}%, transparent ${b}%)`);
      }
      const paint = layers.join(", ") || "none";
      if (list.style.getPropertyValue("--sbx-paint") !== paint) list.style.setProperty("--sbx-paint", paint);
      painted ||= layers.length > 0;
    }
    player.toggleAttribute("data-sbx-painted", painted);
  };

  // SponsorBlock can draw its marks while the video is paused, when no media event fires.
  const watched = new WeakSet();
  const watchBar = (video, player) => {
    const bar = player.querySelector(".ytp-progress-bar");
    if (!bar || watched.has(bar)) return;
    watched.add(bar);
    new content.MutationObserver(() => {
      if (!(video.duration > 0) || player.classList.contains("ad-showing")) return;
      followChapters(video, player);
      paintBar(player);
      offerSkip(video, player);
    }).observe(bar, { childList: true, subtree: true });
    // Acts only when SponsorBlock's popup is added, removed or relabelled.
    const about = node => node.classList?.contains("sponsorSkipNoticeParent") || node.querySelector?.(".sponsorSkipNoticeParent");
    new content.MutationObserver(records => {
      if (records.some(r => (r.target.nodeType === 1 ? r.target : r.target.parentElement)?.closest(".sponsorSkipNoticeParent")
        || [...r.addedNodes, ...r.removedNodes].some(about))) offerSkip(video, player);
    }).observe(player, { childList: true, characterData: true, subtree: true });
  };

  const paintBall = (video, player) => {
    const at = (video.currentTime / video.duration) * 100;
    let color = "";
    for (const mark of player.querySelectorAll("#previewbar > li.previewbar")) {
      const from = parseFloat(mark.style.left);
      const to = 100 - parseFloat(mark.style.right);
      if (at >= from && at < to) {
        // The computed colour includes the user's own category colours. Later marks are the shorter
        // ones drawn on top, so the last match wins.
        color = content.getComputedStyle(mark).backgroundColor;
      }
    }
    if (color) {
      if (player.style.getPropertyValue("--sbx-segment") !== color) {
        player.style.setProperty("--sbx-segment", color);
        // Text on the filled Skip button: black on a light colour, white on a dark one.
        const [r, g, b] = (color.match(/\d+(\.\d+)?/g) || [0, 0, 0]).map(Number);
        player.style.setProperty("--sbx-segment-on", 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#000" : "#fff");
      }
      if (!player.hasAttribute("data-sbx-in-segment")) player.setAttribute("data-sbx-in-segment", "true");
    } else if (player.hasAttribute("data-sbx-in-segment")) {
      player.removeAttribute("data-sbx-in-segment");
      player.style.removeProperty("--sbx-segment");
      player.style.removeProperty("--sbx-segment-on");
    }
  };

  // SponsorBlock reuses its popup after a skip, with the button reading Unskip or Reskip. Tag those
  // so the stylesheet hides them.
  const tagUnskip = player => {
    for (const notice of player.querySelectorAll(".sponsorSkipNoticeParent")) {
      const label = notice.querySelector('[id^="sponsorSkipUnskipButton"]')?.textContent.trim() ?? "";
      notice.toggleAttribute("data-sbx-unskip", /^(unskip|reskip|undo|redo)\b/i.test(label));
    }
  };

  // SponsorBlock offers Skip when playback runs into a segment, but not reliably after a jump into the
  // middle of one. So while inside a sponsor segment with no SponsorBlock Skip showing, offer our own.
  const offerSkip = (video, player) => {
    tagUnskip(player);
    const now = video.currentTime;
    let target = 0;
    if (!player.classList.contains("ad-showing")) {
      for (const mark of player.querySelectorAll('#previewbar > li.previewbar[sponsorblock-category="sponsor"]')) {
        const end = Number(mark.dataset.sbxChapterEnd ?? mark.dataset.sbxEnd);
        if (now >= Number(mark.dataset.sbxStart) && now < end - 0.5) target = Math.max(target, end);
      }
    }
    const theirs = [...player.querySelectorAll('.sponsorSkipNoticeParent:not([data-sbx-unskip]) [id^="sponsorSkipUnskipButton"]')]
      .some(button => button.getClientRects().length > 0);
    let button = player.querySelector(".sbx-skip");
    if (!target || theirs) {
      button?.remove();
      return;
    }
    if (!button) {
      button = player.ownerDocument.createElement("button");
      button.type = "button";
      button.className = "sbx-skip";
      button.textContent = "Skip";
      const added = button;
      button.addEventListener("click", event => {
        event.stopPropagation(); // or the player would also pause
        video.currentTime = Math.min(Number(added.dataset.target), video.duration - 0.1);
        added.remove();
      });
      player.append(button);
    }
    button.dataset.target = target;
  };

  const lastTime = new WeakMap(); // where each video was playing before a jump

  // A SponsorBlock skip is a jump from inside its segment to its end. Move that landing point to the
  // chapter's end. (This covers its button, its key and auto skip alike.)
  const redirectSkip = (video, player) => {
    const from = lastTime.get(video);
    const to = video.currentTime;
    if (from === undefined) return;
    for (const mark of player.querySelectorAll("#previewbar > li.previewbar[data-sbx-chapter-end]")) {
      const start = Number(mark.dataset.sbxStart);
      const end = Number(mark.dataset.sbxEnd);
      const chapterEnd = Number(mark.dataset.sbxChapterEnd);
      // Past the chapter's end already: let the skip through, or it would only jump back to the same spot.
      if (from >= start - 2 && from < Math.min(end, chapterEnd) - 0.3 && Math.abs(to - end) <= 1 && Math.abs(chapterEnd - to) > 0.5) {
        const target = Math.min(chapterEnd, video.duration - 0.1);
        lastTime.set(video, target); // so this jump is not treated as another skip
        video.currentTime = target;
        return;
      }
    }
  };

  const handle = event => {
    const video = event.target;
    const player = video?.closest?.(".html5-video-player");
    if (!player || !(video.duration > 0)) return;
    // An advert has its own timeline, so segments and chapters never apply to it.
    if (player.classList.contains("ad-showing")) {
      lastTime.delete(video);
      player.removeAttribute("data-sbx-in-segment");
      player.querySelector(".sbx-skip")?.remove();
      return;
    }
    followChapters(video, player);
    if (event.type === "seeking") redirectSkip(video, player);
    else if (!video.seeking) lastTime.set(video, video.currentTime);
    paintBall(video, player);
    paintBar(player);
    watchBar(video, player);
    offerSkip(video, player);
  };

  // Media events do not bubble, so listen in the capture phase. One listener per page, which also
  // survives YouTube switching videos without reloading.
  const watch = () => {
    const doc = content.document;
    // The script stays with the tab after it leaves YouTube: set up YouTube pages only.
    if (!/(^|\.)(youtube\.com|youtube-nocookie\.com)$/.test(doc?.location?.host ?? "")) return;
    if (!doc.documentElement || doc.documentElement.hasAttribute("sbx-ball")) return;
    doc.documentElement.setAttribute("sbx-ball", "true");
    for (const type of ["timeupdate", "seeking", "seeked", "loadeddata"]) doc.addEventListener(type, handle, true);
  };

  watch();
  // The same frame script instance serves later pages in this tab.
  addEventListener("DOMContentLoaded", watch, true);
})();
