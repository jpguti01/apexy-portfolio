import 'server-only';

import { cookies, headers } from 'next/headers';
import { COUNTRY_COOKIE, normalizeCountry, readCountryFromHeaders } from './country';

export async function getServerCountry(fallback?: string | null): Promise<string | null> {
  const cookieStore = await cookies();
  const headerStore = await headers();
  return (
    normalizeCountry(cookieStore.get(COUNTRY_COOKIE)?.value) ??
    readCountryFromHeaders(headerStore) ??
    normalizeCountry(fallback)
  );
}
