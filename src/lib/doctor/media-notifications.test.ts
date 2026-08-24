import { describe, expect, it } from 'vitest';
import {
  buildDemoPatientMediaNotifications,
  isPatientMediaNotificationType,
} from './media-notifications';

describe('doctor media notifications', () => {
  it('recognizes patient media notification types', () => {
    expect(isPatientMediaNotificationType('food_photo_uploaded')).toBe(true);
    expect(isPatientMediaNotificationType('progress_photo_uploaded')).toBe(true);
    expect(isPatientMediaNotificationType('workout_media_uploaded')).toBe(true);
    expect(isPatientMediaNotificationType('like')).toBe(false);
  });

  it('builds a complete demo inbox for specialist review', () => {
    const items = buildDemoPatientMediaNotifications(new Date('2026-08-10T12:00:00.000Z'));
    expect(items).toHaveLength(3);
    expect(items.map((item) => item.category)).toEqual(['meal', 'exercise', 'progress']);
    expect(items.some((item) => item.mediaKind === 'video')).toBe(true);
    expect(items.every((item) => item.isDemo)).toBe(true);
    expect(items.filter((item) => item.readAt === null)).toHaveLength(2);
  });
});
