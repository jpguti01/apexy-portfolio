// src/lib/tokens/anti-fraud.test.ts
import { describe, it, expect } from 'vitest';
import { checkCommentQuality, checkRecipePublicationQuality, checkWorkoutPublicationQuality } from './anti-fraud';

describe('checkCommentQuality', () => {
  it('rejects bodies under 10 chars', () => {
    expect(checkCommentQuality('ok')).toEqual({ ok: false, reason: 'too_short' });
    expect(checkCommentQuality('   ola    ')).toEqual({ ok: false, reason: 'too_short' });
  });
  it('rejects emoji-only', () => {
    expect(checkCommentQuality('\u{1F525}'.repeat(10))).toEqual({ ok: false, reason: 'emoji_only' });
  });
  it('accepts well-formed comments', () => {
    expect(checkCommentQuality('Receita maravilhosa, vou tentar!')).toEqual({ ok: true });
  });
});

describe('checkRecipePublicationQuality', () => {
  it('rejects without ingredients', () => {
    expect(checkRecipePublicationQuality({
      title: 'Receita teste', cover_url: 'http://x', ingredients: [], steps: [{ text: 'a' }],
    })).toEqual({ ok: false, reason: 'too_few_ingredients' });
  });
  it('rejects with 1 ingredient', () => {
    expect(checkRecipePublicationQuality({
      title: 'Ovo cozido', cover_url: 'http://x',
      ingredients: [{ food_name: 'ovo', amount: '1' }], steps: [{ text: 'cozinhar' }],
    })).toEqual({ ok: false, reason: 'too_few_ingredients' });
  });
  it('rejects without instructions', () => {
    expect(checkRecipePublicationQuality({
      title: 'Salada', cover_url: 'http://x',
      ingredients: [
        { food_name: 'alface', amount: '50g' },
        { food_name: 'tomate', amount: '1u' },
        { food_name: 'azeite', amount: '5ml' },
      ],
      steps: [],
    })).toEqual({ ok: false, reason: 'no_instructions' });
  });
  it('rejects without cover_url', () => {
    expect(checkRecipePublicationQuality({
      title: 'Salada', cover_url: null,
      ingredients: [
        { food_name: 'alface', amount: '50g' },
        { food_name: 'tomate', amount: '1u' },
        { food_name: 'azeite', amount: '5ml' },
      ],
      steps: [{ text: 'misturar' }],
    })).toEqual({ ok: false, reason: 'no_cover' });
  });
  it('rejects title under 5 chars', () => {
    expect(checkRecipePublicationQuality({
      title: 'OK', cover_url: 'http://x',
      ingredients: [
        { food_name: 'a', amount: '1' },
        { food_name: 'b', amount: '1' },
        { food_name: 'c', amount: '1' },
      ],
      steps: [{ text: 'misturar' }],
    })).toEqual({ ok: false, reason: 'title_too_short' });
  });
  it('accepts a complete recipe', () => {
    expect(checkRecipePublicationQuality({
      title: 'Salada caesar caseira', cover_url: 'http://x',
      ingredients: [
        { food_name: 'alface', amount: '50g' },
        { food_name: 'tomate', amount: '1u' },
        { food_name: 'azeite', amount: '5ml' },
      ],
      steps: [{ text: 'misturar tudo' }],
    })).toEqual({ ok: true });
  });
});

describe('checkWorkoutPublicationQuality', () => {
  it('rejects with < 3 exercises', () => {
    expect(checkWorkoutPublicationQuality({
      title: 'Treino A', cover_url: 'http://x',
      exercises: [
        { name: 'agachamento', sets: 3, reps: 10 },
        { name: 'leg press', sets: 3, reps: 12 },
      ],
    })).toEqual({ ok: false, reason: 'too_few_exercises' });
  });
  it('rejects exercise without sets/reps', () => {
    expect(checkWorkoutPublicationQuality({
      title: 'Treino A', cover_url: 'http://x',
      exercises: [
        { name: 'agachamento', sets: 3, reps: 10 },
        { name: 'leg press', sets: null, reps: null },
        { name: 'cadeira', sets: 3, reps: 12 },
      ],
    })).toEqual({ ok: false, reason: 'missing_sets_or_reps' });
  });
  it('accepts a complete workout', () => {
    expect(checkWorkoutPublicationQuality({
      title: 'Treino de pernas A', cover_url: 'http://x',
      exercises: [
        { name: 'agachamento livre', sets: 4, reps: 10 },
        { name: 'leg press 45º',     sets: 3, reps: 12 },
        { name: 'cadeira flexora',   sets: 3, reps: 15 },
      ],
    })).toEqual({ ok: true });
  });
});
