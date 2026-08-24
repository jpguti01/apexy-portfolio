import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { LOCALE_COOKIE, LOCALE_SOURCE_COOKIE, SUPPORTED_LOCALES } from '@/i18n/config';
import { UNITS_COOKIE, MEASUREMENT_SYSTEMS } from '@/lib/units/config';
import { countryToSystem } from '@/lib/units/detect';
import { COUNTRY_COOKIE, normalizeCountry } from '@/lib/geo/country';

const BodySchema = z
  .object({
    locale: z.enum(SUPPORTED_LOCALES).optional(),
    measurement_system: z.enum(MEASUREMENT_SYSTEMS).optional(),
    country: z.string().trim().length(2).optional(),
  })
  .refine((b) => b.locale || b.measurement_system || b.country, {
    message: 'at least one of locale, measurement_system or country is required',
  });

const COOKIE_OPTS = { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' as const };

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid preferences' }, { status: 400 });
  }

  const country = normalizeCountry(parsed.data.country);
  if (parsed.data.country && !country) {
    return NextResponse.json({ error: 'invalid preferences' }, { status: 400 });
  }

  const { locale } = parsed.data;
  const measurement_system = parsed.data.measurement_system ?? (country ? countryToSystem(country) : undefined);
  const res = NextResponse.json({ ok: true, locale, measurement_system, country });

  if (locale) {
    res.cookies.set(LOCALE_COOKIE, locale, COOKIE_OPTS);
    res.cookies.set(LOCALE_SOURCE_COOKIE, 'manual', COOKIE_OPTS);
  }
  if (measurement_system) res.cookies.set(UNITS_COOKIE, measurement_system, COOKIE_OPTS);
  if (country) res.cookies.set(COUNTRY_COOKIE, country, COOKIE_OPTS);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const patch: { locale?: string; measurement_system?: string; country?: string } = {};
    if (locale) patch.locale = locale;
    if (measurement_system) patch.measurement_system = measurement_system;
    if (country) patch.country = country;
    if (Object.keys(patch).length) {
      await supabase.from('profiles').update(patch).eq('user_id', user.id);
    }
  }

  return res;
}
