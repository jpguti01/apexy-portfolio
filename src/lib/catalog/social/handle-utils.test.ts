import { describe, it, expect } from 'vitest';
import { normalizeHandle } from './handle-utils';

describe('normalizeHandle', () => {
  it('returns the handle for a clean valid input', () => {
    expect(normalizeHandle('jpguti')).toBe('jpguti');
    expect(normalizeHandle('abc')).toBe('abc');
    expect(normalizeHandle('user-name_42')).toBe('user-name_42');
  });

  it('strips leading @ prefix', () => {
    expect(normalizeHandle('@jpguti')).toBe('jpguti');
  });

  it('strips URL-encoded @ prefix (%40)', () => {
    expect(normalizeHandle('%40jpguti')).toBe('jpguti');
  });

  it('rejects empty string', () => {
    expect(normalizeHandle('')).toBeNull();
  });

  it('rejects handles shorter than 3 chars', () => {
    expect(normalizeHandle('ab')).toBeNull();
    expect(normalizeHandle('@a')).toBeNull();
  });

  it('rejects handles longer than 30 chars', () => {
    expect(normalizeHandle('a'.repeat(31))).toBeNull();
  });

  it('rejects uppercase characters', () => {
    expect(normalizeHandle('Jpguti')).toBeNull();
    expect(normalizeHandle('@JPGUTI')).toBeNull();
  });

  it('rejects whitespace', () => {
    expect(normalizeHandle('jp guti')).toBeNull();
    expect(normalizeHandle(' jpguti')).toBeNull();
  });

  it('rejects special characters not in [a-z0-9_-]', () => {
    expect(normalizeHandle('jp.guti')).toBeNull();
    expect(normalizeHandle('jp$guti')).toBeNull();
    expect(normalizeHandle('jp/guti')).toBeNull();
  });

  it('rejects malformed URL encoding gracefully', () => {
    expect(normalizeHandle('%E0%A4%A')).toBeNull();
  });

  it('handles minimum-length handle (3 chars)', () => {
    expect(normalizeHandle('abc')).toBe('abc');
  });

  it('handles maximum-length handle (30 chars)', () => {
    const max = 'a'.repeat(30);
    expect(normalizeHandle(max)).toBe(max);
  });
});
