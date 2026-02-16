import { CaretContext } from './selection.utils';

/** Result of parsing bracket context around the caret. */
export interface BracketContext {
  /** The text node the caret is in. */
  node: Node;
  /** Full text content of the node. */
  text: string;
  /** Index where startSymbol begins. */
  bracketStart: number;
  /** The text between startSymbol and the caret (or endSymbol). */
  query: string;
  /** Text before the startSymbol. */
  before: string;
  /** Text after the caret position. */
  after: string;
}

/**
 * Look backward from the caret for a startSymbol, returning the bracket context.
 * Returns null if the caret is not inside a bracket expression.
 */
export function parseBracketContext(
  caret: CaretContext,
  startSymbol: string,
  endSymbol: string,
): BracketContext | null {
  if (caret.node.nodeType !== Node.TEXT_NODE) return null;

  const text = caret.node.textContent || '';
  const textBeforeCursor = text.substring(0, caret.offset);
  const bracketStart = textBeforeCursor.lastIndexOf(startSymbol);
  if (bracketStart === -1) return null;

  const query = text.substring(bracketStart + startSymbol.length, caret.offset);
  if (query.includes(endSymbol) || query.includes('\n')) return null;

  return {
    node: caret.node,
    text,
    bracketStart,
    query,
    before: text.substring(0, bracketStart),
    after: text.substring(caret.offset),
  };
}

/**
 * Check if the user just completed a full `[fieldName]` pattern.
 * Returns the matched field name and surrounding text, or null.
 */
export function parseCompletedField(
  caret: CaretContext,
  startSymbol: string,
  endSymbol: string,
  validFields: string[],
): BracketContext | null {
  if (caret.node.nodeType !== Node.TEXT_NODE) return null;

  const text = caret.node.textContent || '';
  const cursorPos = caret.offset;

  // Must end with endSymbol right before cursor
  if (cursorPos < endSymbol.length) return null;
  if (text.substring(cursorPos - endSymbol.length, cursorPos) !== endSymbol) return null;

  // Search backward for startSymbol
  const searchArea = text.substring(0, cursorPos - endSymbol.length);
  const bracketStart = searchArea.lastIndexOf(startSymbol);
  if (bracketStart === -1) return null;

  const fieldName = text.substring(bracketStart + startSymbol.length, cursorPos - endSymbol.length);
  if (fieldName.includes(endSymbol)) return null;
  if (!validFields.includes(fieldName)) return null;

  return {
    node: caret.node,
    text,
    bracketStart,
    query: fieldName,
    before: text.substring(0, bracketStart),
    after: text.substring(cursorPos),
  };
}
