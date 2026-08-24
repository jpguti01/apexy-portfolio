import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';
import {
  DEFAULT_LOCALE,
  isValidLocale,
  LOCALE_COOKIE,
  ROUTE_LOCALE_HEADER,
  type Locale,
} from './config';

const NAMESPACES = ['common', 'auth', 'onboarding', 'today', 'my-plan', 'account', 'help', 'patient-drafts', 'invitations', 'apex', 'doctor', 'professional', 'hormone-care', 'medical', 'legacy'] as const;

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const routeLocale = headerStore.get(ROUTE_LOCALE_HEADER);
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  let locale: Locale;
  if (isValidLocale(routeLocale)) {
    locale = routeLocale;
  } else if (isValidLocale(cookieLocale)) {
    locale = cookieLocale;
  } else {
    locale = DEFAULT_LOCALE;
  }

  const messages = Object.fromEntries(
    await Promise.all(
      NAMESPACES.map(async (ns) => [
        ns,
        (await import(`../../messages/${locale}/${ns}.json`)).default,
      ]),
    ),
  );

  return { locale, messages };
});
