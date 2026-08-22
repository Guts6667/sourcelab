import { describe, expect, it } from 'vitest';

import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  const databaseUrl =
    'postgresql://sourcelab:local-only@localhost:5433/sourcelab';

  it('uses 3000 when PORT is absent', () => {
    expect(loadConfig({ DATABASE_URL: databaseUrl })).toEqual({
      PORT: 3000,
      DATABASE_URL: databaseUrl,
    });
  });

  it('parses a valid port', () => {
    expect(loadConfig({ PORT: '4100', DATABASE_URL: databaseUrl })).toEqual({
      PORT: 4100,
      DATABASE_URL: databaseUrl,
    });
  });

  it.each(['0', '70000', '12.5', 'not-a-port'])(
    'rejects invalid PORT=%s',
    (port) => {
      expect(() =>
        loadConfig({ PORT: port, DATABASE_URL: databaseUrl }),
      ).toThrow();
    },
  );

  it.each([
    { value: undefined, label: 'missing' },
    { value: 'x', label: 'malformed' },
    { value: 'https://example.com/db', label: 'non PostgreSQL' },
  ])('rejects a $label database URL', ({ value }) => {
    expect(() =>
      loadConfig(value === undefined ? {} : { DATABASE_URL: value }),
    ).toThrow();
  });
});
