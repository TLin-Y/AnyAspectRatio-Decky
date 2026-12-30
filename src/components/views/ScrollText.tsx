import { Focusable } from "@decky/ui";
import { type ReactNode, useRef } from "react";
import { scrollBox } from "../../services/focus";

/**
 * Long text the D-pad scrolls half a screen at a time. Without its own up/down handlers Steam jumps
 * straight to the end of a page whose last control is above the text. Dialogs do not scroll by
 * themselves: maxHeight puts the text in a box that does.
 */
export function ScrollText({ children, maxHeight }: { children: ReactNode; maxHeight?: string }) {
  const text = useRef<HTMLDivElement>(null);
  const scroll = (direction: 1 | -1) => () => {
    const box = scrollBox(text.current);
    // Without a height the text is on a hidden tab: let the focus leave it.
    if (!box || !text.current?.offsetHeight) return false;
    const view = box.getBoundingClientRect();
    const place = text.current.getBoundingClientRect();
    const hidden = direction > 0 ? place.bottom - view.bottom : view.top - place.top;
    if (hidden <= 1) return false;
    box.scrollBy({ top: direction * Math.min(hidden, box.clientHeight / 2), behavior: "smooth" });
    return true;
  };
  const content = (
    <Focusable ref={text} noFocusRing style={{ width: "100%" }} {...{ focusable: true, onMoveUp: scroll(-1), onMoveDown: scroll(1) }}>
      {children}
    </Focusable>
  );
  return maxHeight ? <div className="aar-scroll-pane" style={{ maxHeight, overflowY: "auto" }}>{content}</div> : content;
}
