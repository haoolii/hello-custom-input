/** Wrap any bare text nodes (direct children of container) in <span> elements. */
export function wrapBareTextNodes(container: HTMLElement): void {
  Array.from(container.childNodes).forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE && node.textContent) {
      const span = document.createElement('span');
      span.textContent = node.textContent;
      container.replaceChild(span, node);
    }
  });
}

/** Append a text span to a parent element. No-op if text is empty. */
export function appendTextSpan(parent: HTMLElement, text: string): void {
  if (!text) return;
  const span = document.createElement('span');
  span.textContent = text;
  parent.appendChild(span);
}
