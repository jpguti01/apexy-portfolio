import { describe, it, expect } from 'vitest';
import {
  segmentsToVtt,
  chunkTranscriptAroundTimestamp,
  chunkPlainTranscriptByProportion,
  type TranscribeSegment,
} from '../transcribe';

describe('segmentsToVtt', () => {
  it('produces valid WEBVTT header + cue blocks', () => {
    const segments: TranscribeSegment[] = [
      { id: 0, start: 0, end: 2.5, text: 'Olá pessoal' },
      { id: 1, start: 2.5, end: 5, text: 'bem-vindos ao tutorial' },
    ];
    const vtt = segmentsToVtt(segments);
    expect(vtt.startsWith('WEBVTT')).toBe(true);
    expect(vtt).toContain('00:00:00.000 --> 00:00:02.500');
    expect(vtt).toContain('Olá pessoal');
    expect(vtt).toContain('00:00:02.500 --> 00:00:05.000');
    expect(vtt).toContain('bem-vindos ao tutorial');
  });

  it('handles empty array', () => {
    expect(segmentsToVtt([])).toBe('WEBVTT\n');
  });

  it('formats hours correctly', () => {
    const segments: TranscribeSegment[] = [
      { id: 0, start: 3661.5, end: 3665, text: 'cena longa' },
    ];
    const vtt = segmentsToVtt(segments);
    expect(vtt).toContain('01:01:01.500 --> 01:01:05.000');
  });
});

describe('chunkTranscriptAroundTimestamp', () => {
  const segments: TranscribeSegment[] = [
    { id: 0, start: 0, end: 10, text: 'introdução ao tema' },
    { id: 1, start: 10, end: 30, text: 'explicação do conceito' },
    { id: 2, start: 30, end: 60, text: 'exemplo prático' },
    { id: 3, start: 60, end: 120, text: 'aprofundamento' },
    { id: 4, start: 120, end: 180, text: 'conclusão final' },
  ];

  it('returns chunk centered on timestamp', () => {
    const r = chunkTranscriptAroundTimestamp(segments, 45, 30);
    expect(r.chunk).toContain('exemplo prático');
    expect(r.chunk).toContain('aprofundamento');
  });

  it('expands window correctly', () => {
    const r = chunkTranscriptAroundTimestamp(segments, 45, 60);
    expect(r.chunk).toContain('explicação do conceito');
    expect(r.chunk).toContain('exemplo prático');
    expect(r.chunk).toContain('aprofundamento');
  });

  it('handles timestamp before first segment', () => {
    const r = chunkTranscriptAroundTimestamp(segments, 0, 15);
    expect(r.chunk).toContain('introdução ao tema');
  });

  it('returns empty chunk when no segments overlap window', () => {
    const r = chunkTranscriptAroundTimestamp(segments, 999, 5);
    expect(r.chunk).toBe('');
  });
});

describe('chunkPlainTranscriptByProportion', () => {
  it('returns slice centered on proportional position', () => {
    const txt = 'A'.repeat(1000) + 'TARGET' + 'B'.repeat(1000);
    const r = chunkPlainTranscriptByProportion(txt, 50, 100, 100);
    expect(r).toContain('TARGET');
  });

  it('handles empty input', () => {
    expect(chunkPlainTranscriptByProportion('', 10, 20)).toBe('');
  });

  it('handles 0 duration', () => {
    const r = chunkPlainTranscriptByProportion('hello world', 10, 0);
    expect(r.length).toBeGreaterThan(0);
  });
});
