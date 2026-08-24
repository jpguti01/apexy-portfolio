import { ImageResponse } from 'next/og';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Params = Promise<{ tutorialId: string }>;

/**
 * GET /api/academy/share-card/[tutorialId]
 *
 * IG Story-friendly PNG (1080x1920) — title + duration + topo do transcript +
 * selo "Apex Academy". Para sharing "I completed: <tutorial>".
 */
export async function GET(_req: Request, { params }: { params: Params }) {
  const { tutorialId } = await params;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new NextResponse('unauthorized', { status: 401 });

  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('id, title, description, duration_sec, audience, published_at, archived_at')
    .eq('id', tutorialId)
    .maybeSingle();
  const tutorial = tutRes.data as {
    title: string;
    description: string | null;
    duration_sec: number;
    audience: string;
    published_at: string | null;
    archived_at: string | null;
  } | null;
  if (!tutorial) return new NextResponse('not found', { status: 404 });

  const minutes = Math.floor(tutorial.duration_sec / 60);
  const seconds = Math.floor(tutorial.duration_sec % 60).toString().padStart(2, '0');

  return new ImageResponse(
    (
      <div
        style={{
          width: '1080px',
          height: '1920px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(180deg, #0a0a0e 0%, #14141b 40%, #1a1a1f 100%)',
          padding: '120px 80px',
          fontFamily: 'system-ui',
          color: '#ffffff',
        }}
      >
        {/* Top — brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '20px',
              background: '#d4f56a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '40px',
              fontWeight: 900,
              color: '#000',
            }}
          >
            A
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '36px', fontWeight: 800, letterSpacing: '0' }}>Apex Academy</span>
            <span style={{ fontSize: '24px', color: '#a0a0aa', marginTop: '4px' }}>concluído ✓</span>
          </div>
        </div>

        {/* Center — title + meta */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
          <div
            style={{
              fontSize: '36px',
              color: '#d4f56a',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
            }}
          >
            tutorial assistido
          </div>
          <div
            style={{
              fontSize: '96px',
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: '0',
            }}
          >
            {tutorial.title.length > 90 ? tutorial.title.slice(0, 87) + '…' : tutorial.title}
          </div>
          {tutorial.description && (
            <div
              style={{
                fontSize: '34px',
                color: '#c8c8d0',
                lineHeight: 1.4,
              }}
            >
              {tutorial.description.length > 180 ? tutorial.description.slice(0, 177) + '…' : tutorial.description}
            </div>
          )}
          <div
            style={{
              display: 'flex',
              gap: '24px',
              marginTop: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '16px 28px',
                background: 'rgba(212, 245, 106, 0.1)',
                border: '2px solid rgba(212, 245, 106, 0.3)',
                borderRadius: '999px',
                fontSize: '32px',
                color: '#d4f56a',
                fontWeight: 700,
              }}
            >
              ⏱ {minutes}:{seconds}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '16px 28px',
                background: 'rgba(255,255,255,0.05)',
                border: '2px solid rgba(255,255,255,0.1)',
                borderRadius: '999px',
                fontSize: '32px',
                color: '#fff',
                fontWeight: 600,
              }}
            >
              {tutorial.audience === 'doctor' ? 'Profissional' : 'Saúde'}
            </div>
          </div>
        </div>

        {/* Bottom — CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
          <div style={{ fontSize: '32px', color: '#a0a0aa', textAlign: 'center' }}>
            mais ciência. menos achismo.
          </div>
          <div style={{ fontSize: '40px', fontWeight: 800, color: '#fff', letterSpacing: '0' }}>
            apexy.app
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1920 }
  );
}
