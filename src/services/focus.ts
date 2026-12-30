/** Steam follows the browser's focus event, which only comes while this panel has the keyboard. Without it the D-pad goes on from the old place. */
export function takeFocus(node: HTMLElement | null | undefined) {
  node?.focus();
  node?.dispatchEvent(new Event("focus"));
}

const scrolls = (node: HTMLElement) =>
  node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY);

/** The box that scrolls `node`. */
export function scrollBox(node: HTMLElement | null): HTMLElement | null {
  let box = node?.parentElement ?? null;
  while (box && !scrolls(box)) box = box.parentElement;
  return box;
}

/**
 * Scroll almost a whole screen, so the last lines stay in view. The focus comes along, or the next D-pad press would jump back.
 * The focus stays inside `page`: Decky's own Back button floats over it. Returns false at the end.
 */
export function scrollPage(page: HTMLElement | null, direction: 1 | -1): boolean {
  const box = scrollBox(page);
  if (!page || !box) return false;
  const before = box.scrollTop;
  box.scrollBy({ top: direction * box.clientHeight * 0.85 });
  const target = box.scrollTop;
  if (target === before) return false;
  const view = box.getBoundingClientRect();
  // A whole control, or half a screen of a long text.
  const inView = (node: Element) => {
    const { top, bottom, height } = node.getBoundingClientRect();
    return height > 0 && Math.min(bottom, view.bottom) - Math.max(top, view.top) >= Math.min(height, view.height / 2) - 1;
  };
  const focused = page.ownerDocument.activeElement;
  if (!page.contains(focused) || !inView(focused as Element)) {
    takeFocus([...page.querySelectorAll<HTMLElement>("button, [tabindex]")].find((node) => node.checkVisibility() && inView(node)));
    box.scrollTop = target; // Steam moves what gets the focus towards the middle.
  }
  return true;
}
