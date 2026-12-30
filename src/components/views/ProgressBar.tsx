import { HIGHLIGHT_YELLOW } from "../../services/formatters";
import { Info } from "./ui";

const TRACK = { height: "6px", marginTop: "4px", borderRadius: "3px", overflow: "hidden", background: "rgba(255,255,255,0.2)" };
const BAR = { height: "100%", borderRadius: "3px", background: HIGHLIGHT_YELLOW };

/** A yellow label over a bar. Without `done` (0 to 1) the bar runs back and forth. */
export function ProgressBar({ label, done }: { label: string; done?: number }) {
  return (
    <div role="status" style={{ width: "100%" }}>
      <Info level="warning">{label}</Info>
      <div style={TRACK}>
        <div style={done === undefined
          ? { ...BAR, width: "30%", animation: "aar-progress 1.2s ease-in-out infinite" }
          : { ...BAR, width: `${100 * done}%` }}
        />
      </div>
      {done === undefined && (
        <style>{"@keyframes aar-progress { from { transform: translateX(-100%); } to { transform: translateX(340%); } }"}</style>
      )}
    </div>
  );
}
