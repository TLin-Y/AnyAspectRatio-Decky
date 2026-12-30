// Opening the panel or the Games tab scans and fetches the catalog by itself; the manual buttons are an opt-in on the Deck.
import { createStore } from "./store";
import { DESKTOP_ACTIONS } from "./platform";

const KEY = "AnyAspectRatio.manualRefresh";

function stored(): boolean {
  try {
    const value = localStorage.getItem(KEY);
    return value === null ? DESKTOP_ACTIONS !== null : value === "1";
  } catch {
    return DESKTOP_ACTIONS !== null;
  }
}

const shown = createStore(stored());

export const manualRefreshShown = shown.get;
export const useManualRefresh = shown.use;

export function setManualRefreshShown(show: boolean) {
  shown.set(show);
  try {
    localStorage.setItem(KEY, show ? "1" : "0");
  } catch {
    // Not saved across restarts; it still applies until then.
  }
}
