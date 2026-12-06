import type { RedFlag } from "@/lib/api/client";

export interface TextSegment {
  text: string;
  flag: RedFlag | null;
  warningNumber: number | null;
}

/**
 * Map Python code-point indices (0..codePointLen) to JS UTF-16 string indices.
 * Verified against backend fixture `emoji_devanagari_zw.json` where
 * `span=[48, 57]` (code points in original text) slices `"share OTP"`.
 */
export function buildCodePointToUtf16Map(text: string): number[] {
  const map: number[] = [0];
  let utf16Offset = 0;
  for (const ch of text) {
    utf16Offset += ch.length;
    map.push(utf16Offset);
  }
  return map;
}

export function sliceByCodePointSpan(
  text: string,
  span: readonly [number, number] | number[],
  cpMap?: number[]
): { startUtf16: number; endUtf16: number; text: string } {
  const map = cpMap ?? buildCodePointToUtf16Map(text);
  const maxCp = map.length - 1;
  const startCp = Math.max(0, Math.min(span[0] ?? 0, maxCp));
  const endCp = Math.max(startCp, Math.min(span[1] ?? startCp, maxCp));
  const startUtf16 = map[startCp];
  const endUtf16 = map[endCp];
  return {
    startUtf16,
    endUtf16,
    text: text.slice(startUtf16, endUtf16),
  };
}

/**
 * Split `originalText` into safe, non-overlapping segments while preserving
 * the API's order for `redFlags` (numbered 1..N in API order).
 */
export function buildHighlightedSegments(
  originalText: string,
  redFlags: readonly RedFlag[]
): TextSegment[] {
  if (!originalText) return [];
  if (!redFlags.length) {
    return [{ text: originalText, flag: null, warningNumber: null }];
  }

  const cpMap = buildCodePointToUtf16Map(originalText);
  const mapped = redFlags
    .map((flag, idx) => {
      const { startUtf16, endUtf16 } = sliceByCodePointSpan(
        originalText,
        flag.span,
        cpMap
      );
      return { flag, warningNumber: idx + 1, startUtf16, endUtf16 };
    })
    .filter((item) => item.endUtf16 > item.startUtf16);

  // Build non-overlapping intervals by position while keeping each flag's API warningNumber
  const byStart = [...mapped].sort((a, b) => a.startUtf16 - b.startUtf16);
  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const item of byStart) {
    if (item.startUtf16 < cursor) {
      // Overlapping span: clip start to cursor so text is never duplicated
      if (item.endUtf16 <= cursor) continue;
      segments.push({
        text: originalText.slice(cursor, item.endUtf16),
        flag: item.flag,
        warningNumber: item.warningNumber,
      });
      cursor = item.endUtf16;
      continue;
    }

    if (item.startUtf16 > cursor) {
      segments.push({
        text: originalText.slice(cursor, item.startUtf16),
        flag: null,
        warningNumber: null,
      });
    }

    segments.push({
      text: originalText.slice(item.startUtf16, item.endUtf16),
      flag: item.flag,
      warningNumber: item.warningNumber,
    });
    cursor = item.endUtf16;
  }

  if (cursor < originalText.length) {
    segments.push({
      text: originalText.slice(cursor),
      flag: null,
      warningNumber: null,
    });
  }

  return segments;
}
