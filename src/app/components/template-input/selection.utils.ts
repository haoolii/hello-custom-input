export interface CaretContext {
  node: Node;
  offset: number;
}

/** Get the current caret position from the browser Selection API. */
export function getCaretContext(): CaretContext | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  return { node: range.startContainer, offset: range.startOffset };
}

/** Set the caret at a specific node and offset. */
export function setCursorAt(node: Node, offset: number): void {
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  sel.removeAllRanges();
  sel.addRange(range);
}

/** Place the caret right after a field element (on the next text node). */
export function placeCursorAfterField(fieldEl: HTMLElement): void {
  const next = fieldEl.nextSibling;
  if (!next) return;
  const target = next.nodeType === Node.TEXT_NODE ? next : next.firstChild;
  if (!target) return;
  setCursorAt(target, 1);
}
