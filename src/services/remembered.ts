import { useState } from "react";

// Steam unmounts the Quick Access panel content while a dialog is open, so navigation
// state kept only in React would reset to the first tab when the dialog closes.
const values = new Map<string, unknown>();

/** useState whose value outlives the component, for state that must survive a remount. A function gets the latest value, also before a redraw. */
export function useRemembered<T>(key: string, initial: T): [T, (value: T | ((latest: T) => T)) => void] {
  const latest = () => (values.has(key) ? (values.get(key) as T) : initial);
  const [value, setValue] = useState<T>(latest());
  const set = (next: T | ((latest: T) => T)) => {
    const result = typeof next === "function" ? (next as (latest: T) => T)(latest()) : next;
    values.set(key, result);
    setValue(result);
  };
  return [value, set];
}
