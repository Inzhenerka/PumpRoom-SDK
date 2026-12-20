import type { Window as HappyWindow } from "happy-dom";

import { version } from "../package.json";

Object.defineProperty(globalThis, "__VERSION__", { configurable: true, value: version });

// Create child windows for postMessage tests without navigating to real pages.
declare global {
  interface Window {
    happyDOM: HappyWindow["happyDOM"];
  }
}
function configureFrames(browser: Window) {
  const { settings } = browser.happyDOM;
  settings.navigation.disableChildFrameNavigation = true;
  settings.enableIframePageLoading = true;
}
configureFrames(window);

// Browser APIs used by the SDK that happy-dom does not implement yet.
window.alert = () => {};

Object.defineProperty(globalThis, "PageTransitionEvent", {
  configurable: true,
  writable: true,
  value: class extends Event {
    readonly persisted: boolean;

    constructor(type: string, options: PageTransitionEventInit = {}) {
      super(type, options);
      this.persisted = options.persisted ?? false;
    }
  },
});
