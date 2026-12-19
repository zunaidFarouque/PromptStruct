import { describe, it, expect } from 'vitest';
import { sanitizeElementContent, estimateTokenCount } from '../src/utils/textSanitizer';

describe('textSanitizer', () => {
  it('strips empty lines and cleans orphan commas', () => {
    const raw = `
      First line,

      , second line,

      third line,
    `;
    const sanitized = sanitizeElementContent(raw);
    expect(sanitized).toBe('First line,\nsecond line,\nthird line');
  });

  it('estimates token counts sensibly', () => {
    const text = 'A futuristic cybernetic operative portrait, 85mm lens, volumetric lighting.';
    const tokens = estimateTokenCount(text);
    expect(tokens).toBeGreaterThan(5);
    expect(tokens).toBeLessThan(30);
  });
});
