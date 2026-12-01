// Zen Volume Control, browser side. Holds each tab's setting, keyed by the tab's browser id, so tabs
// never share one, even on the same site. Nothing is saved to disk.
import { NEUTRAL } from "chrome://sine/content/zen-volume-control/rules.sys.mjs";

export const tabs = new Map();
export const settingForTab = browserId => tabs.get(browserId) ?? NEUTRAL;

export class ZenVolumeParent extends JSWindowActorParent {
  // The one request a page process can make: "what is this tab's sound setting?"
  receiveMessage(message) {
    if (message.name !== "ZenVolume:Get") return null;
    return settingForTab(this.browsingContext?.top?.browserId);
  }
}
