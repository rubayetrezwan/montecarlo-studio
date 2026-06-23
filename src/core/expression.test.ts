import { describe, it, expect } from 'vitest';
import { compile, ExpressionError } from './expression';

describe('compile + evaluate', () => {
  it('evaluates arithmetic with precedence', () => {
    expect(compile('2 + 3 * 4').evaluate({})).toBe(14);
  });

  it('respects parentheses', () => {
    expect(compile('(2 + 3) * 4').evaluate({})).toBe(20);
  });

  it('supports variables', () => {
    expect(compile('revenue - cost').evaluate({ revenue: 100, cost: 40 })).toBe(60);
  });

  it('supports exponentiation (right associative)', () => {
    expect(compile('2 ^ 3 ^ 2').evaluate({})).toBe(512);
  });

  it('supports unary minus', () => {
    expect(compile('-x + 5').evaluate({ x: 3 })).toBe(2);
  });

  it('supports functions', () => {
    expect(compile('max(a, b)').evaluate({ a: 2, b: 9 })).toBe(9);
    expect(compile('sqrt(16)').evaluate({})).toBe(4);
    expect(compile('min(3, 1, 2)').evaluate({})).toBe(1);
  });

  it('reports referenced variable names', () => {
    expect(compile('a + b * a').variables.sort()).toEqual(['a', 'b']);
  });

  it('throws ExpressionError on syntax error', () => {
    expect(() => compile('2 +')).toThrow(ExpressionError);
  });

  it('throws ExpressionError on unknown function', () => {
    expect(() => compile('frobnicate(2)')).toThrow(ExpressionError);
  });

  it('throws on wrong arity for fixed-arity functions', () => {
    expect(() => compile('sqrt(1, 2)')).toThrow(ExpressionError);
  });

  it('does not execute arbitrary JS (no eval surface)', () => {
    expect(() => compile('window')).not.toThrow(); // treated as a variable name
    expect(compile('window').variables).toEqual(['window']);
  });
});
