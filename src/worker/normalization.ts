import { createHash } from 'node:crypto';

export function normalizeMarkdown(input: string): string {
  const normalizedLines = input
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n');

  return `${normalizedLines.replace(/\n+$/g, '')}\n`;
}

export function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}
