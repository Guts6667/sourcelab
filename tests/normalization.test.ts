import { describe, expect, it } from 'vitest';

import { normalizeMarkdown, sha256 } from '../src/worker/normalization.js';

describe('Markdown normalization', () => {
  it('normalizes line endings, trailing spaces and the final newline', () => {
    expect(normalizeMarkdown('# Source  \r\n\r\nTexte   \r\n\r\n')).toBe(
      '# Source\n\nTexte\n',
    );
  });

  it('produces the documented SHA-256 for canonical content', () => {
    const normalized = normalizeMarkdown('# Source\r\n');

    expect(normalized).toBe('# Source\n');
    expect(sha256(normalized)).toBe(
      'bc0f7a2bc3aaaa2629e0a72f483f8ca62fcee7f5933dc776dd567a68a8b258e9',
    );
  });

  it('gives equivalent inputs the same canonical representation', () => {
    const windows = normalizeMarkdown('# Titre  \r\nTexte\r\n');
    const unix = normalizeMarkdown('# Titre\nTexte\n\n');

    expect(windows).toBe(unix);
    expect(sha256(windows)).toBe(sha256(unix));
  });
});
