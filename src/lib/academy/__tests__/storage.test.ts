import { describe, it, expect } from 'vitest';
import {
  buildVideoPath,
  buildThumbnailPath,
  getThumbnailPublicUrl,
  TUTORIALS_BUCKET,
  TUTORIAL_THUMBS_BUCKET,
} from '../storage';

describe('storage path builders', () => {
  it('builds video path with default mp4 ext', () => {
    expect(buildVideoPath('abc-123')).toBe('abc-123/video.mp4');
  });

  it('builds video path with custom ext', () => {
    expect(buildVideoPath('abc-123', 'webm')).toBe('abc-123/video.webm');
  });

  it('builds thumbnail path with default jpg', () => {
    expect(buildThumbnailPath('xyz-456')).toBe('xyz-456/thumb.jpg');
  });

  it('builds public thumbnail URL correctly', () => {
    const url = getThumbnailPublicUrl('https://abc.supabase.co/', 'tut-1/thumb.jpg');
    expect(url).toBe('https://abc.supabase.co/storage/v1/object/public/tutorial-thumbnails/tut-1/thumb.jpg');
  });

  it('handles trailing slash in supabase URL', () => {
    const a = getThumbnailPublicUrl('https://abc.supabase.co/', 'p/t.jpg');
    const b = getThumbnailPublicUrl('https://abc.supabase.co', 'p/t.jpg');
    expect(a).toBe(b);
  });

  it('exports bucket names', () => {
    expect(TUTORIALS_BUCKET).toBe('tutorials');
    expect(TUTORIAL_THUMBS_BUCKET).toBe('tutorial-thumbnails');
  });
});
