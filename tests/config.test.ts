import { describe, expect, it } from 'vitest';

import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('uses 3000 when PORT is absent', () => {
    expect(loadConfig({})).toEqual({ PORT: 3000 });
  });

  it('parses a valid port', () => {
    expect(loadConfig({ PORT: '4100' })).toEqual({ PORT: 4100 });
  });

  it.each(['0', '70000', '12.5', 'not-a-port'])(
    'rejects invalid PORT=%s',
    (port) => {
      expect(() => loadConfig({ PORT: port })).toThrow();
    },
  );
});
