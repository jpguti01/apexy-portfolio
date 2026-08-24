import { describe, it, expect } from 'vitest';
import { validateChapters } from '../chapters';

describe('validateChapters', () => {
  it('accepts well-formed chapters', () => {
    const raw = {
      chapters: [
        { title: 'Introdução', slug: 'introducao', start_sec: 0, end_sec: 30 },
        { title: 'Passo 1', slug: 'passo-1', start_sec: 30, end_sec: 90 },
      ],
    };
    const result = validateChapters(raw, 120);
    expect(result).toHaveLength(2);
    expect(result[0].title).toBe('Introdução');
    expect(result[1].start_sec).toBe(30);
  });

  it('rejects when chapters is not array', () => {
    expect(() => validateChapters({ chapters: 'nope' }, 60)).toThrow();
  });

  it('rejects empty title', () => {
    expect(() => validateChapters({ chapters: [{ title: '', start_sec: 0, end_sec: 10 }] }, 60)).toThrow();
  });

  it('rejects end <= start', () => {
    expect(() => validateChapters({
      chapters: [{ title: 'X', start_sec: 10, end_sec: 10 }],
    }, 60)).toThrow();
  });

  it('auto-generates slug if missing', () => {
    const result = validateChapters({
      chapters: [{ title: 'Cápitulo Avançado', start_sec: 0, end_sec: 30 }],
    }, 60);
    expect(result[0].slug).toMatch(/capitulo-avancado/);
    expect(result[0].slug).not.toMatch(/[áéíóúçãâ]/);
  });

  it('rejects out-of-order chapters', () => {
    expect(() => validateChapters({
      chapters: [
        { title: 'A', start_sec: 30, end_sec: 60 },
        { title: 'B', start_sec: 0, end_sec: 20 },
      ],
    }, 90)).toThrow();
  });
});
