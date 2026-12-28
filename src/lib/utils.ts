import { clsx, type ClassValue } from "clsx"
import type { KeyboardEvent } from "react"
import { twMerge } from "tailwind-merge"

import { announce } from "@/lib/client/announce"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * True while an IME (Japanese, Chinese, Korean, …) is composing text. Keys
 * pressed then belong to the IME: Enter confirms a candidate, Escape cancels,
 * arrows move through candidates. Keydown handlers on text fields must ignore
 * them or they send/commit half-typed text. `keyCode === 229` covers Safari,
 * which clears `isComposing` before the confirming Enter reaches script.
 */
export function isImeComposing(e: KeyboardEvent): boolean {
  return e.nativeEvent.isComposing || e.keyCode === 229
}

/**
 * CommonMark forbids an ordered list starting at anything other than 1 from
 * interrupting a paragraph. So when the model emits a heading/paragraph line
 * directly followed by `5.` (no blank line between), the `5.`, `6.`, … get
 * absorbed into the paragraph as soft-wrapped text instead of becoming list
 * items — which is why items 1–4 render but 5+ collapse. Insert the missing
 * blank line before any numbered-list run that is glued to a preceding
 * non-list, non-blank line so the parser re-opens a list there.
 */
export function normalizeMarkdownLists(src: string): string {
  if (!src) return src;
  const lines = src.split("\n");
  const out: string[] = [];
  let insideFence = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*```/.test(line)) insideFence = !insideFence;

    if (!insideFence && /^\s*\d+\.\s/.test(line)) {
      const prev = out[out.length - 1];
      const prevIsListItem =
        prev !== undefined && /^\s*(\d+\.|[-*+])\s/.test(prev);
      if (prev !== undefined && prev.trim() !== "" && !prevIsListItem) {
        out.push("");
      }
    }
    out.push(line);
  }

  return out.join("\n");
}

/**
 * Convert markdown source to readable plain text suitable for pasting into
 * other apps. Handles bold/italic, inline code, fenced code blocks, tables,
 * headings, blockquotes, links, images, and horizontal rules.
 */
export function stripMarkdown(md: string): string {
  let s = md;

  // Fenced code blocks — keep content, strip fences
  s = s.replace(/^```[^\n]*\n([\s\S]*?)^```/gm, "$1");

  // Table rows — convert pipes to tabs, strip alignment rows
  s = s.replace(/^\|(.+)\|$/gm, (_, row: string) =>
    row
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean)
      .join("\t"),
  );
  // Remove table separator rows (e.g. ---|---:)
  s = s.replace(/^[\t -]+$/gm, "");

  // Headings — strip leading #s
  s = s.replace(/^#{1,6}\s+/gm, "");

  // Blockquotes — strip leading >
  s = s.replace(/^>\s?/gm, "");

  // Horizontal rules
  s = s.replace(/^[-*_]{3,}\s*$/gm, "");

  // Bold + italic
  s = s.replace(/\*{1,3}([^*]+)\*{1,3}/g, "$1");
  s = s.replace(/_{1,3}([^_]+)_{1,3}/g, "$1");

  // Inline code — keep the content
  s = s.replace(/`([^`]+)`/g, "$1");

  // Images — keep alt text
  s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");

  // Links — keep link text
  s = s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");

  // Collapse 3+ blank lines to 2
  s = s.replace(/\n{3,}/g, "\n\n");

  return s.trim();
}

let fieldSizingSupported: boolean | undefined

/**
 * Grow a textarea to fit its content, up to `maxPx`. Where CSS
 * `field-sizing: content` is supported the textarea sizes itself (it carries
 * `field-sizing-content` and a `max-h-*` cap) and this does nothing, since an
 * inline height would override it. Elsewhere this is the fallback.
 */
export function autosizeTextarea(el: HTMLTextAreaElement, maxPx: number): void {
  fieldSizingSupported ??= CSS.supports("field-sizing", "content")
  if (fieldSizingSupported) return
  el.style.height = "auto"
  el.style.height = `${Math.min(el.scrollHeight, maxPx)}px`
}

/**
 * Copy text and announce the result to screen readers. The site is served over
 * HTTPS, where the async Clipboard API is available in every supported browser,
 * so there is no `execCommand` fallback. A missing API or a denied permission
 * both resolve to `false`.
 */
export async function copyToClipboard(
  text: string,
  successMessage = "Copied to clipboard",
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    announce(successMessage)
    return true
  } catch {
    announce("Couldn't copy to the clipboard")
    return false
  }
}
