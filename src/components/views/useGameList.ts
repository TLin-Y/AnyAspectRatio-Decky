import { useEffect, useRef, useState } from "react";
import { getCachedScan, getLog, scanSupportedGames } from "../../services/callables";
import { errorText } from "../../services/formatters";
import { withSteamNames } from "../../services/steamNames";
import type { SupportedGameReport } from "../../services/types";

const LOG_LINES_SHOWN = 8;

/** The plugin log lines since the last "Scan started". */
function scanProgress(log: string): string {
  const lines = log.split("\n");
  const start = lines.map((line) => line.endsWith(" Scan started")).lastIndexOf(true);
  if (start < 0) return "";
  return lines.slice(start + 1).slice(-LOG_LINES_SHOWN).join("\n");
}

/** The scanned games: the saved scan first, then whatever the newest scan finds. */
export function useGameList() {
  /** undefined while the saved scan is read, null when there is none. */
  const [report, setReport] = useState<SupportedGameReport | null | undefined>(undefined);
  const [scannedAt, setScannedAt] = useState("");
  const [scanning, setScanning] = useState<"manual" | "auto" | null>(null);
  const [scanLog, setScanLog] = useState("");
  const newestScan = useRef(0);
  const finishedScans = useRef(0);

  /** Scan again; returns the error text instead of throwing. Only the newest scan changes the list or ends the busy state. */
  const scan = async (shownAs: "manual" | "auto" | null = null): Promise<string | null> => {
    const id = ++newestScan.current;
    if (shownAs) setScanning(shownAs);
    try {
      const result = await scanSupportedGames();
      if (id === newestScan.current) {
        finishedScans.current += 1;
        setReport(withSteamNames(result));
        setScannedAt(new Date().toISOString());
      }
      return null;
    } catch (error) {
      return errorText(error);
    } finally {
      if (id === newestScan.current) setScanning(null);
    }
  };

  const showSavedScan = async () => {
    const finishedBefore = finishedScans.current;
    const saved = await getCachedScan().catch(() => null);
    if (finishedScans.current !== finishedBefore) return; // A scan finished meanwhile: its result is newer.
    if (saved?.report) {
      setReport(withSteamNames(saved.report));
      setScannedAt(saved.scanned_at);
    } else {
      setReport((current) => current ?? null);
    }
  };

  useEffect(() => {
    if (scanning !== "manual") return;
    let open = true;
    const timer = window.setInterval(() => {
      getLog(200).then(({ content }) => { if (open) setScanLog(scanProgress(content)); }, () => undefined);
    }, 1000);
    return () => {
      open = false;
      window.clearInterval(timer);
      setScanLog("");
    };
  }, [scanning]);

  return { report, setReport, scannedAt, scanning, scanLog, scan, showSavedScan };
}
