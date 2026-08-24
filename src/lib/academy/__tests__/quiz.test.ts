import { describe, it, expect } from 'vitest';
import { validateQuiz, scoreQuiz, QUIZ_PASS_THRESHOLD } from '../quiz';

describe('validateQuiz', () => {
  const valid = {
    questions: [
      { question: 'Q1?', options: ['A', 'B', 'C', 'D'], correctIndex: 2, rationale: 'porque C' },
      { question: 'Q2?', options: ['W', 'X', 'Y', 'Z'], correctIndex: 0, rationale: 'porque W' },
      { question: 'Q3?', options: ['1', '2', '3', '4'], correctIndex: 3, rationale: 'porque 4' },
    ],
  };

  it('accepts well-formed quiz', () => {
    const out = validateQuiz(valid);
    expect(out).toHaveLength(3);
    expect(out[0].correctIndex).toBe(2);
    expect(out[2].rationale).toBe('porque 4');
  });

  it('rejects not exactly 3 questions', () => {
    expect(() => validateQuiz({ questions: valid.questions.slice(0, 2) })).toThrow();
    expect(() => validateQuiz({ questions: [...valid.questions, valid.questions[0]] })).toThrow();
  });

  it('rejects options not length 4', () => {
    const bad = {
      questions: [
        { question: 'Q?', options: ['A', 'B', 'C'], correctIndex: 0, rationale: 'r' },
        valid.questions[1], valid.questions[2],
      ],
    };
    expect(() => validateQuiz(bad)).toThrow();
  });

  it('rejects correctIndex out of range', () => {
    const bad = {
      questions: [
        { question: 'Q?', options: ['A', 'B', 'C', 'D'], correctIndex: 4, rationale: 'r' },
        valid.questions[1], valid.questions[2],
      ],
    };
    expect(() => validateQuiz(bad)).toThrow();
  });

  it('rejects empty question text', () => {
    const bad = {
      questions: [
        { question: '', options: ['A', 'B', 'C', 'D'], correctIndex: 0, rationale: 'r' },
        valid.questions[1], valid.questions[2],
      ],
    };
    expect(() => validateQuiz(bad)).toThrow();
  });
});

describe('scoreQuiz', () => {
  const quiz = [
    { question: 'Q1', options: ['a', 'b', 'c', 'd'], correctIndex: 2, rationale: '' },
    { question: 'Q2', options: ['a', 'b', 'c', 'd'], correctIndex: 0, rationale: '' },
    { question: 'Q3', options: ['a', 'b', 'c', 'd'], correctIndex: 3, rationale: '' },
  ];

  it('scores all correct', () => {
    const r = scoreQuiz(quiz, [2, 0, 3]);
    expect(r.score).toBe(3);
    expect(r.total).toBe(3);
    expect(r.passed).toBe(true);
  });

  it('passes at threshold (2/3)', () => {
    const r = scoreQuiz(quiz, [2, 0, 0]);
    expect(r.score).toBe(2);
    expect(r.passed).toBe(true);
    expect(r.passThreshold).toBe(QUIZ_PASS_THRESHOLD);
  });

  it('fails below threshold (1/3)', () => {
    const r = scoreQuiz(quiz, [2, 1, 1]);
    expect(r.score).toBe(1);
    expect(r.passed).toBe(false);
  });

  it('scores all wrong', () => {
    const r = scoreQuiz(quiz, [0, 1, 2]);
    expect(r.score).toBe(0);
    expect(r.passed).toBe(false);
  });

  it('throws when answer count mismatches', () => {
    expect(() => scoreQuiz(quiz, [0, 1])).toThrow();
  });

  it('returns correct indices for review', () => {
    const r = scoreQuiz(quiz, [0, 0, 0]);
    expect(r.correctIndices).toEqual([2, 0, 3]);
  });
});
