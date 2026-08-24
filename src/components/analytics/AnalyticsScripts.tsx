/**
 * AnalyticsScripts — injeta GA4 + Meta Pixel no <head> se as env vars
 * estiverem setadas.
 *
 * Usado em src/app/layout.tsx logo apos o Cloudflare Web Analytics
 * beacon (que ja existia).
 *
 * Por que server component:
 *  Renderiza scripts no HTML inicial — Google/Meta crawlers veem as
 *  tags imediatamente, sem precisar hidratacao do React.
 *
 * Por que NEXT_PUBLIC_*:
 *  Tags GA4/Meta sao public-facing por natureza (ID aparece no HTML
 *  como string). NEXT_PUBLIC_ permite acesso client-side seguro.
 *
 * Opt-in: quando nenhuma var setada, ZERO scripts injetados. Sem
 * overhead em dev/preview.
 */

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

export function AnalyticsScripts({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return (
    <>
      {/* Google Analytics 4 */}
      {GA_ID && (
        <>
          <script
            async
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
          />
          <script

            dangerouslySetInnerHTML={{
              __html: `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', '${GA_ID}', {
  page_path: window.location.pathname,
  anonymize_ip: true,
});
`,
            }}
          />
        </>
      )}

      {/* Meta Pixel */}
      {META_PIXEL_ID && (
        <script

          dangerouslySetInnerHTML={{
            __html: `
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];if(s&&s.parentNode){s.parentNode.insertBefore(t,s)}else{(b.head||b.documentElement).appendChild(t)}}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');
`,
          }}
        />
      )}
    </>
  );
}

/**
 * Fallback no-script (Meta Pixel best practice):
 * Renderize separadamente no <body> se for usar.
 */
export function MetaPixelNoscript({ enabled }: { enabled: boolean }) {
  if (!enabled || !META_PIXEL_ID) return null;
  return (
    <noscript>
      { }
      <img
        height="1"
        width="1"
        style={{ display: "none" }}
        src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
        alt=""
      />
    </noscript>
  );
}
