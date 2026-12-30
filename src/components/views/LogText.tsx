import { Info } from "./ui";
import { ALERT_RED, HIGHLIGHT_YELLOW, MUTED_GRAY } from "../../services/formatters";

const LEVEL_COLORS = { error: ALERT_RED, warning: HIGHLIGHT_YELLOW, info: "#ffffff", debug: MUTED_GRAY };
type Level = keyof typeof LEVEL_COLORS;
const LEVELS: Record<string, Level> = {
  trace: "debug", debug: "debug", info: "info", warn: "warning", warning: "warning",
  error: "error", err: "error", critical: "error", fatal: "error",
};

// "[2026-12-29 10:13:53.096] [MGS4_ARFix] [info] [dllmain.cpp:12] text" from the mods, with any part but the time
// missing, and "2026-12-29 10:13:53,096 INFO text" from the plugin.
const TIME = /^\[?(?:(\d{4}-\d\d-\d\d) )?(\d\d:\d\d:\d\d)(?:[.,]\d+)?\]?\s*/;
const LEVEL = new RegExp(`^(?:\\[[\\w .-]+\\] )?\\[?(${Object.keys(LEVELS).join("|")})\\]?(?::? )(?:\\[[\\w.-]+:\\d+\\] )?`, "i");
const RULER = /^[-=*_]{5,}$/;

export type LogLine = { date: string; time: string; level: Level; text: string };

/** A line without a time continues the one before it, such as an error's details, and keeps its level. */
export function parseLog(content: string): LogLine[] {
  const lines: LogLine[] = [];
  for (const line of content.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const before = lines[lines.length - 1];
    const time = TIME.exec(line);
    const rest = time ? line.slice(time[0].length) : line;
    const level = LEVEL.exec(rest);
    lines.push({
      date: time?.[1] ?? before?.date ?? "",
      time: time?.[2] ?? "",
      level: level ? LEVELS[level[1].toLowerCase()] : time ? "info" : before?.level ?? "info",
      text: level ? rest.slice(level[0].length) : rest,
    });
  }
  return lines;
}

export function LogText({ text }: { text: string }) {
  const lines = parseLog(text);
  return (
    <Info>
      {lines.map(({ date, time, level, text: message }, index) => (
        <div key={index} style={{ marginBottom: "3px", color: LEVEL_COLORS[level] }}>
          {date !== (lines[index - 1]?.date ?? "") && <div style={{ color: MUTED_GRAY }}><strong>{date}</strong></div>}
          {RULER.test(message) ? <div style={{ borderTop: `1px solid ${MUTED_GRAY}`, margin: "6px 0", opacity: 0.5 }} /> : (
            <>
              {time && <span style={{ color: MUTED_GRAY }}>{time} </span>}
              {(level === "error" || level === "warning") && time && <strong>{level.toUpperCase()} </strong>}
              {message}
            </>
          )}
        </div>
      ))}
    </Info>
  );
}
