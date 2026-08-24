import { ImageResponse } from 'next/og'
import fs from 'node:fs'
import path from 'node:path'

export const alt = 'Apexy — Performance & Saúde'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const wordmarkBase64 = `data:image/png;base64,${fs
  .readFileSync(path.join(process.cwd(), 'public/brand/apexy-wordmark-t.png'))
  .toString('base64')}`

// Design 2.0 colors (mirror :root tokens — can't use CSS vars in OG runtime).
const BG = '#1a1a1f'           // --d2-bg
const ACCENT = '#d4f56a'       // --d2-accent
const TEAL = '#d4f56a'         // --brand-teal
const TEXT_MUTED = 'rgba(244,241,234,0.55)' // --d2-text-muted-ish

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: BG,
          backgroundImage: `radial-gradient(ellipse 60% 50% at 50% 55%, rgba(212,245,106,0.18) 0%, rgba(212,245,106,0.06) 35%, transparent 70%)`,
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(180deg, rgba(255,255,255,0.025) 0%, transparent 30%, transparent 70%, rgba(0,0,0,0.35) 100%)',
            display: 'flex',
          }}
        />

        {/* Wordmark — rectangular 5.51:1. Width≈620 → height≈112. */}
        <img
          src={wordmarkBase64}
          width={620}
          height={112}
          alt="Apexy"
          style={{
            objectFit: 'contain',
            filter: 'drop-shadow(0 0 32px rgba(212,245,106,0.22))',
            marginBottom: 12,
          }}
        />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            marginTop: 24,
          }}
        >
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              backgroundColor: ACCENT,
              boxShadow: `0 0 12px rgba(212,245,106,0.7)`,
              display: 'flex',
            }}
          />
          <span
            style={{
              fontSize: 22,
              letterSpacing: '0.42em',
              textTransform: 'uppercase',
              color: 'rgba(244,241,234,0.85)',
              fontWeight: 500,
            }}
          >
            Performance &amp; Saúde
          </span>
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              backgroundColor: TEAL,
              boxShadow: `0 0 12px rgba(212,245,106,0.7)`,
              display: 'flex',
            }}
          />
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: 44,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              fontSize: 16,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              color: TEXT_MUTED,
              fontWeight: 500,
            }}
          >
            apexy.app
          </span>
        </div>
      </div>
    ),
    { ...size },
  )
}
