import type { ReactElement } from 'react';

interface Props {
  doctorName: string;
  specialty: string | null;
  avatarUrl: string | null;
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

export function ProfileOgTemplate({
  doctorName,
  specialty,
  avatarUrl,
}: Props): ReactElement {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #1a1a1f 0%, #2d2d35 100%)',
        padding: 64,
        position: 'relative',
      }}
    >
      {avatarUrl ? (

        <img
          src={avatarUrl}
          width={180}
          height={180}
          style={{ borderRadius: 999, border: '4px solid #d4f56a' }}
        />
      ) : (
        <div
          style={{
            width: 180,
            height: 180,
            borderRadius: 999,
            backgroundColor: 'rgba(212, 245, 106, 0.15)',
            border: '4px solid #d4f56a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 64,
            fontWeight: 800,
            color: '#d4f56a',
          }}
        >
          {getInitials(doctorName)}
        </div>
      )}
      <div
        style={{
          fontSize: 56,
          color: 'white',
          fontWeight: 800,
          marginTop: 32,
          display: 'flex',
        }}
      >
        {doctorName}
      </div>
      {specialty && (
        <div
          style={{
            fontSize: 28,
            color: '#a0a0a8',
            marginTop: 12,
            display: 'flex',
          }}
        >
          {specialty}
        </div>
      )}
      <div
        style={{
          marginTop: 40,
          padding: '12px 28px',
          borderRadius: 999,
          backgroundColor: '#d4f56a',
          color: '#1a1a1f',
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: 2,
          textTransform: 'uppercase',
          display: 'flex',
        }}
      >
        Veja agenda
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 32,
          fontSize: 18,
          color: '#a0a0a8',
          display: 'flex',
        }}
      >
        apexy.app
      </div>
    </div>
  );
}
