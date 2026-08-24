import type { ReactElement } from 'react';

interface Props {
  title: string;
  doctorName: string;
  specialty: string | null;
  avatarUrl: string | null;
  chipLabel?: string;
}

function getInitials(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'A'
  );
}

export function BlogOgTemplate({
  title,
  doctorName,
  specialty,
  avatarUrl,
  chipLabel = 'ARTIGO',
}: Props): ReactElement {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(135deg, #1a1a1f 0%, #2d2d35 100%)',
        padding: 64,
        position: 'relative',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          marginTop: 'auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              backgroundColor: '#d4f56a',
              color: '#1a1a1f',
              padding: '6px 14px',
              borderRadius: 999,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: 2,
              textTransform: 'uppercase',
              display: 'flex',
            }}
          >
            {chipLabel}
          </div>
        </div>
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            color: 'white',
            lineHeight: 1.1,
            letterSpacing: -1,
            display: 'flex',
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            marginTop: 24,
          }}
        >
          {avatarUrl ? (

            <img
              src={avatarUrl}
              width={72}
              height={72}
              style={{ borderRadius: 999, border: '2px solid #d4f56a' }}
            />
          ) : (
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 999,
                backgroundColor: 'rgba(212, 245, 106, 0.15)',
                border: '2px solid #d4f56a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28,
                fontWeight: 800,
                color: '#d4f56a',
              }}
            >
              {getInitials(doctorName)}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 24, color: 'white', fontWeight: 600 }}>
              {doctorName}
            </div>
            {specialty && (
              <div style={{ fontSize: 18, color: '#a0a0a8' }}>{specialty}</div>
            )}
          </div>
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 32,
          right: 32,
          fontSize: 16,
          color: '#a0a0a8',
          letterSpacing: 1,
          display: 'flex',
        }}
      >
        apexy.app
      </div>
    </div>
  );
}
