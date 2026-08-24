import { afterEach, describe, expect, it } from 'vitest';
import { isAuthorizedCronRequest } from './cron-auth';

describe('cron authorization', () => {
  afterEach(() => delete process.env.CRON_SECRET);

  it('fails closed when CRON_SECRET is absent, including Bearer undefined', () => {
    const request = new Request('https://apexy.app/api/cron/test', {
      headers: { authorization: 'Bearer undefined' },
    });
    expect(isAuthorizedCronRequest(request)).toBe(false);
  });

  it('accepts only the configured bearer secret', () => {
    process.env.CRON_SECRET = 'a-long-random-secret';
    expect(isAuthorizedCronRequest(new Request('https://apexy.app', {
      headers: { authorization: 'Bearer a-long-random-secret' },
    }))).toBe(true);
    expect(isAuthorizedCronRequest(new Request('https://apexy.app', {
      headers: { authorization: 'Bearer wrong' },
    }))).toBe(false);
  });
});
