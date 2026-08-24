import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';
import { withSentryConfig } from '@sentry/nextjs';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  devIndicators: {
    position: "top-right",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "api.dicebear.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(self), payment=(self), usb=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
        ],
      },
      {
        source: "/widget/clinico",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors ${process.env.CHATWOOT_BASE_URL || "'self'"};`,
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      // Encurtador de share links — `/s/<id>` → `/api/share/<id>/redirect`.
      // Mantém o handler único e permite URLs curtas para WhatsApp/Instagram.
      { source: "/s/:id", destination: "/api/share/:id/redirect" },

      // IndexNow key file — Bing/Yandex exigem que o keyLocation esteja
      // no root do dominio (ou abaixo) pra validar URLs em qualquer path.
      // Antes estava em /api/indexnow-key (so validava /api/*). Agora
      // /<keyhex>.txt mapeia pro mesmo handler que serve a chave.
      {
        source: "/:key([A-Za-z0-9_-]{8,128}).txt",
        destination: "/api/indexnow-key",
      },
    ];
  },
  async redirects() {
    return [
      // Apex multi-domain rename: /clinico -> /apex (Sub-projeto C1, 2026-05-06)
      { source: "/clinico", destination: "/apex", permanent: true },
      { source: "/clinico/:path*", destination: "/apex/:path*", permanent: true },
    ];
  },
};

export default withSentryConfig(withNextIntl(nextConfig), {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !process.env.CI,
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
  },
  webpack: {
    automaticVercelMonitors: true,
    treeshake: {
      removeDebugLogging: true,
    },
  },
});
