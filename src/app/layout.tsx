import './globals.css'
// Fonte CJK (chinês simplificado). O CSS só declara @font-face — os woff2 são
// baixados pelo browser apenas quando glifos CJK aparecem (locale zh-CN), via
// regra :lang no globals.css. Import dinâmico quebra o Turbopack (async ref).
import '@fontsource/noto-sans-sc/400.css'
import '@fontsource/noto-sans-sc/600.css'
import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { cookies } from 'next/headers'
import { ThemeProvider } from '@/components/theme/theme-provider'
import { isTheme, isAccent, DEFAULT_THEME, DEFAULT_ACCENT } from '@/lib/theme/types'
import { PwaMetaTags } from '@/components/pwa/pwa-meta-tags'
import { PwaRegister } from '@/components/pwa/pwa-register'
import { ReferralCapture } from '@/components/rewards/referral-capture'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getMessages } from 'next-intl/server'
import { UnitsProvider } from '@/lib/units/units-provider'
import { isValidSystem, DEFAULT_SYSTEM, UNITS_COOKIE, type MeasurementSystem } from '@/lib/units/config'
import { JsonLd } from '@/components/seo/json-ld'
import { orgSchema, websiteSchema, softwareAppSchema, schemaGraph } from '@/lib/seo/json-ld'
import { SEO_VERIFICATION, SITE_NAME, SITE_URL } from '@/lib/seo/site'
import { languageAlternatesFor } from '@/lib/seo/markets'
import { getPlatformStats, getRealRatingForSchema } from '@/lib/seo/platform-stats'
import { AnalyticsScripts, MetaPixelNoscript } from '@/components/analytics/AnalyticsScripts'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { ChunkErrorReloader } from '@/components/system/chunk-error-reloader'
import { LegacyStaticCopyLocalizer } from '@/components/i18n/legacy-static-copy-localizer'
import { MarketSwitchBanner } from '@/components/seo/market-switch-banner'
import { CookieConsent } from '@/components/privacy/cookie-consent'
import { ANALYTICS_CONSENT_COOKIE, isAnalyticsConsent } from '@/lib/privacy/analytics-consent'
import { RouteProgressBar } from '@/components/nav/route-progress-bar'

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-inter',
  display: 'swap',
})

const jetMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jet-mono',
  display: 'swap',
})

const siteUrl = SITE_URL

const title = {
  default: 'Apexy Performance — Saúde, treino e nutrição em um app',
  template: '%s | Apexy Performance',
}
const description =
  'Acompanhamento nutricional e esportivo com especialistas verificados. Consultas, plano alimentar, treino guiado, check-in diário e IA copiloto — tudo em um só lugar.'

const keywords = [
  'nutricionista online',
  'personal trainer online',
  'app de dieta',
  'app de treino',
  'plano alimentar',
  'plano de treino',
  'consulta nutricional online',
  'emagrecimento saudável',
  'acompanhamento nutricional',
  'saúde digital',
  'apexy',
]

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  keywords,
  applicationName: SITE_NAME,
  manifest: '/manifest.webmanifest',
  alternates: {
    canonical: '/',
    languages: languageAlternatesFor('home'),
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: SITE_NAME,
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: siteUrl,
    siteName: SITE_NAME,
    title: title.default,
    description,
    alternateLocale: ['en_US'],
  },
  twitter: {
    card: 'summary_large_image',
    title: title.default,
    description,
    creator: '@apexyhealth',
    site: '@apexyhealth',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  category: 'health',
  authors: [{ name: 'Apexy', url: siteUrl }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  ...(SEO_VERIFICATION.google || SEO_VERIFICATION.bing || SEO_VERIFICATION.yandex
    ? {
        verification: {
          ...(SEO_VERIFICATION.google && { google: SEO_VERIFICATION.google }),
          ...(SEO_VERIFICATION.bing && { other: { 'msvalidate.01': SEO_VERIFICATION.bing } }),
          ...(SEO_VERIFICATION.yandex && { yandex: SEO_VERIFICATION.yandex }),
        },
      }
    : {}),
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#09090f',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  const messages = await getMessages()

  const cookieStore = await cookies()
  const themeCookie = cookieStore.get('apex-theme')?.value
  const accentCookie = cookieStore.get('apex-accent')?.value
  const initialTheme = themeCookie && isTheme(themeCookie) ? themeCookie : DEFAULT_THEME
  const initialAccent = accentCookie && isAccent(accentCookie) ? accentCookie : DEFAULT_ACCENT

  const unitsCookie = cookieStore.get(UNITS_COOKIE)?.value
  const initialSystem: MeasurementSystem = isValidSystem(unitsCookie) ? unitsCookie : DEFAULT_SYSTEM
  const analyticsCookie = cookieStore.get(ANALYTICS_CONSENT_COOKIE)?.value
  const analyticsConsent = isAnalyticsConsent(analyticsCookie) ? analyticsCookie : null
  const analyticsEnabled = analyticsConsent === 'granted'

  // Stats reais pro JSON-LD softwareAppSchema. Se ainda nao ha reviews,
  // getRealRatingForSchema retorna null e aggregateRating e omitido do
  // JSON-LD (evita Google flagar como review spam).
  const stats = await getPlatformStats()
  const realRating = getRealRatingForSchema(stats)

  return (
    <html
      lang={locale}
      data-theme={initialTheme}
      data-accent={initialAccent}
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${jetMono.variable} scroll-smooth`}
      suppressHydrationWarning
    >
      <head>
        {/*
          Silencia hydration warnings causados por atributos injetados por
          extensoes (Bitdefender bis_skin_checked, Grammarly data-gr-*, etc).
          Dupla protecao:
          1. Intercepta console.error (compat com React legacy)
          2. MutationObserver remove os atributos ANTES do React detectar
             mismatch (cobre o Next 16 dev overlay que nao passa por console)
        */}
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(function(){var o=console.error;console.error=function(){var t='';for(var i=0;i<arguments.length;i++){if(typeof arguments[i]==='string')t+=arguments[i]}var h=/hydrated but some attributes|hydration mismatch|server rendered HTML didn't match/i.test(t);var e=/bis_skin_checked|bis_use|data-bis-config|data-dynamic-id|data-gr-[a-z-]+|data-new-gr-c-s-check-loaded|data-darkreader|data-cz-/.test(t);if(h&&e)return;o.apply(console,arguments)};var A=['bis_skin_checked','bis_use','data-bis-config'];function c(n){if(!n||n.nodeType!==1)return;for(var i=0;i<A.length;i++)if(n.hasAttribute(A[i]))n.removeAttribute(A[i]);var ch=n.children;if(ch)for(var j=0;j<ch.length;j++)c(ch[j])}function b(){c(document.documentElement);new MutationObserver(function(ms){for(var k=0;k<ms.length;k++){var m=ms[k];if(m.type==='attributes'&&A.indexOf(m.attributeName)!==-1)m.target.removeAttribute(m.attributeName);else if(m.type==='childList')m.addedNodes.forEach(c)}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:A})}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',b);else b()})();`,
          }}
        />
        {/* RSS feed autodiscovery — readers (Feedly, Inoreader, etc.) detectam */}
        <link
          rel="alternate"
          type="application/rss+xml"
          href="/feed.xml"
          title="Apexy Performance — Blog (RSS)"
        />
        {/*
          Cloudflare Web Analytics REMOVIDO em 2026-05-30: era 100% redundante
          com Vercel Web Analytics (pageviews privacy-first) + Vercel Speed
          Insights (Core Web Vitals). Ver memory project_vercel_optimizations.
          A env CLOUDFLARE_ANALYTICS_TOKEN pode ser deletada no Vercel.
        */}
        {/* GA4 + Meta Pixel — opt-in via NEXT_PUBLIC_GA_MEASUREMENT_ID + NEXT_PUBLIC_META_PIXEL_ID */}
        <AnalyticsScripts enabled={analyticsEnabled} />
        <PwaMetaTags />
      </head>
      <body suppressHydrationWarning>
        <MetaPixelNoscript enabled={analyticsEnabled} />
        <JsonLd
          data={schemaGraph([
            orgSchema(),
            websiteSchema(),
            softwareAppSchema(realRating ?? undefined),
          ])}
        />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <UnitsProvider initialSystem={initialSystem}>
            <ThemeProvider initialTheme={initialTheme} initialAccent={initialAccent}>
              <RouteProgressBar>{children}</RouteProgressBar>
            </ThemeProvider>
          </UnitsProvider>
          <CookieConsent initialConsent={analyticsConsent} />
          <LegacyStaticCopyLocalizer locale={locale} />
        </NextIntlClientProvider>
        <MarketSwitchBanner />
        <PwaRegister />
        <ReferralCapture />
        <ChunkErrorReloader />
        {/* Vercel Web Analytics + Speed Insights (Core Web Vitals reais no dashboard) */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
