/**
 * Sanitizes rendered prompt content by:
 * - Collapsing multiple consecutive blank lines
 * - Trimming leading and trailing blank lines
 * - Removing lines that only consist of whitespace or orphan commas
 * - Cleaning orphan leading commas on lines
 * - Cleaning trailing comma at the very end of the prompt
 */
export function sanitizeElementContent(content: string | undefined | null): string {
  if (!content) return '';

  const normalized = content.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const result: string[] = [];

  for (const rawLine of lines) {
    let trimmed = rawLine.trim();
    if (trimmed.length === 0 || trimmed === ',') {
      continue;
    }
    // Clean orphan leading comma on this line
    trimmed = trimmed.replace(/^,\s*/, '');
    if (trimmed.length > 0) {
      result.push(trimmed);
    }
  }

  // Join lines and strip final trailing comma
  return result.join('\n').replace(/,\s*$/, '').trim();
}

/**
 * Counts rough token estimate for standard LLM/CLIP tokenizers (~4 characters per token).
 */
export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  const words = text.trim().split(/\s+/).filter(Boolean);
  return Math.ceil(words.length * 1.3);
}
