// Zen Auto Archive, page side: is there typed text in a rich-text editor on this page?
export function hasDraft(document) {
  const editors = document?.querySelectorAll('[contenteditable]:not([contenteditable="false"])') ?? [];
  return [...editors].some(editor => editor.textContent.trim() !== "");
}

export class ZenAutoArchiveChild extends (globalThis.JSWindowActorChild ?? Object) {
  receiveMessage() {
    return hasDraft(this.contentWindow?.document);
  }
}
