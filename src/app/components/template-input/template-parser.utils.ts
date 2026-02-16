import { TemplatePart } from '../../models/template.model';

export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildFieldRegex(startSymbol: string, endSymbol: string): RegExp {
  return new RegExp(escapeRegex(startSymbol) + '(.+?)' + escapeRegex(endSymbol), 'g');
}

/** Recursively walk DOM nodes and extract template parts. */
export function walkNodes(container: Node): TemplatePart[] {
  const parts: TemplatePart[] = [];
  container.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      if (text) parts.push({ type: 'text', value: text });
    } else if (node instanceof HTMLElement) {
      if (node.tagName === 'APP-FIELD-TAG') {
        parts.push({ type: 'field', name: node.getAttribute('data-field') || '' });
      } else {
        parts.push(...walkNodes(node));
      }
    }
  });
  return parts;
}

/** Serialize template parts back into a template string. */
export function serializeParts(parts: TemplatePart[], startSymbol: string, endSymbol: string): string {
  return parts
    .map((p) => (p.type === 'field' ? `${startSymbol}${p.name}${endSymbol}` : p.value))
    .join('');
}

/** Resolve template parts with actual data values. */
export function resolveParts(
  parts: TemplatePart[],
  data: Record<string, string>,
  startSymbol: string,
  endSymbol: string,
): string {
  return parts
    .map((p) => (p.type === 'field' ? (data[p.name] ?? `${startSymbol}${p.name}${endSymbol}`) : p.value))
    .join('');
}

/** Detect field references in text parts that don't match valid fields. */
export function detectInvalidFields(
  parts: TemplatePart[],
  validFields: string[],
  startSymbol: string,
  endSymbol: string,
): string[] {
  const invalid: string[] = [];
  const regex = buildFieldRegex(startSymbol, endSymbol);
  for (const part of parts) {
    if (part.type !== 'text') continue;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(part.value)) !== null) {
      if (!validFields.includes(match[1])) invalid.push(match[1]);
    }
    regex.lastIndex = 0;
  }
  return invalid;
}
