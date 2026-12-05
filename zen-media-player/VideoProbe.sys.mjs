// Miniplayer video check. One child runs in every web frame, embedded players in iframes included, and
// answers one question from the browser: is a video with a picture playing with sound here?
export class NatsumiVideoChild extends JSWindowActorChild {
  receiveMessage(message) {
    if (message.name !== "NatsumiVideo:HasVideo") return false;
    return [...(this.document?.querySelectorAll("video") ?? [])]
      .some(v => !v.paused && !v.muted && v.volume > 0 && v.videoWidth > 0);
  }
}

// The browser side takes no requests from pages.
export class NatsumiVideoParent extends JSWindowActorParent {
  receiveMessage() {
    return null;
  }
}
