import { describe, it, expect } from 'vitest';
import {
  CommentCreateSchema,
  CommentHideSchema,
  FollowToggleSchema,
} from './schema';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';
const ANOTHER_UUID = '22222222-2222-4222-8222-222222222222';

describe('CommentCreateSchema', () => {
  it('rejects empty body', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: VALID_UUID,
      body: '',
    });
    expect(r.success).toBe(false);
  });

  it('rejects whitespace-only body (after trim)', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: VALID_UUID,
      body: '   ',
    });
    expect(r.success).toBe(false);
  });

  it('rejects body > 1500 chars', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: VALID_UUID,
      body: 'a'.repeat(1501),
    });
    expect(r.success).toBe(false);
  });

  it('accepts body of exactly 1500 chars', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: VALID_UUID,
      body: 'a'.repeat(1500),
    });
    expect(r.success).toBe(true);
  });

  it('trims body whitespace', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: VALID_UUID,
      body: '   hello world   ',
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.body).toBe('hello world');
    }
  });

  it('accepts a single-character body', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: VALID_UUID,
      body: 'a',
    });
    expect(r.success).toBe(true);
  });

  it('rejects non-UUID content_id', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: 'not-a-uuid',
      body: 'hello',
    });
    expect(r.success).toBe(false);
  });

  it('rejects non-UUID parent_comment_id', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: VALID_UUID,
      body: 'hello',
      parent_comment_id: 'nope',
    });
    expect(r.success).toBe(false);
  });

  it('accepts UUID parent_comment_id', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: VALID_UUID,
      body: 'hello',
      parent_comment_id: ANOTHER_UUID,
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.parent_comment_id).toBe(ANOTHER_UUID);
    }
  });

  it('accepts explicit null parent_comment_id', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: VALID_UUID,
      body: 'hello',
      parent_comment_id: null,
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.parent_comment_id).toBeNull();
    }
  });

  it('defaults parent_comment_id to null when omitted', () => {
    const r = CommentCreateSchema.safeParse({
      content_id: VALID_UUID,
      body: 'hello',
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.parent_comment_id).toBeNull();
    }
  });
});

describe('CommentHideSchema', () => {
  it('accepts a valid UUID', () => {
    const r = CommentHideSchema.safeParse({ comment_id: VALID_UUID });
    expect(r.success).toBe(true);
  });

  it('rejects a non-UUID comment_id', () => {
    const r = CommentHideSchema.safeParse({ comment_id: 'nope' });
    expect(r.success).toBe(false);
  });

  it('rejects missing comment_id', () => {
    const r = CommentHideSchema.safeParse({});
    expect(r.success).toBe(false);
  });
});

describe('FollowToggleSchema', () => {
  it('requires a UUID target_profile_id', () => {
    expect(
      FollowToggleSchema.safeParse({ target_profile_id: VALID_UUID }).success
    ).toBe(true);
    expect(
      FollowToggleSchema.safeParse({ target_profile_id: 'not-uuid' }).success
    ).toBe(false);
    expect(FollowToggleSchema.safeParse({}).success).toBe(false);
  });
});
