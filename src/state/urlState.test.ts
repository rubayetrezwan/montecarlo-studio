import { describe, it, expect } from 'vitest';
import { encodeModel, decodeModel } from './urlState';
import type { Model } from '../core/types';

const model: Model = {
  variables: [
    { id: '1', name: 'a', dist: 'normal', params: { mean: 1, sd: 2 } },
  ],
  formula: 'a * 2',
  trials: 10000,
  seed: 42,
};

describe('url state', () => {
  it('round-trips a model through encode/decode', () => {
    const encoded = encodeModel(model);
    const decoded = decodeModel(encoded);
    expect(decoded).toEqual(model);
  });

  it('returns null for malformed input', () => {
    expect(decodeModel('not-valid-base64-$$$')).toBeNull();
  });
});
