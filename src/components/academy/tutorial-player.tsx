'use client';
import { useEffect, useRef, useState } from 'react';
import Plyr from 'plyr';
import Hls from 'hls.js';
import 'plyr/dist/plyr.css';
import { Sparkles, Share2, Check } from 'lucide-react';
import { QnAOverlay } from './qna-overlay';

type Props = {
  tutorialId: string;
  tutorialTitle?: string;
  duration_sec: number;
  initialT?: number; // seconds — deep link (overrides resume)
  onChapterChange?: (currentSec: number) => void;
};

type EmbedResp = {
  provider: 'supabase' | 'bunny';
  url: string;
  expiresAt: string;
  thumbnailUrl: string | null;
  hasVtt: boolean;
  resume?: { pct: number; positionSec: number; completed: boolean } | null;
};

const PROGRESS_REPORT_INTERVAL_MS = 15_000;

export function TutorialPlayer({
  tutorialId,
  tutorialTitle,
  duration_sec,
  initialT,
  onChapterChange,
}: Props) {
  const [embed, setEmbed] = useState<EmbedResp | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qnaOpen, setQnaOpen] = useState(false);
  const [qnaTimestamp, setQnaTimestamp] = useState(0);

  const [shareState, setShareState] = useState<'idle' | 'sharing' | 'copied'>('idle');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerRef = useRef<Plyr | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const lastReportedSec = useRef(0);
  const lastReportedAt = useRef(0);

  // Fetch embed URL
  useEffect(() => {
    let cancelled = false;
    fetch('/api/academy/embed-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tutorialId }),
    })
      .then((r) => r.json())
      .then((data: EmbedResp & { error?: string }) => {
        if (cancelled) return;
        if (data.error || !data.url) {
          setError(data.error ?? 'Erro ao carregar vídeo');
          return;
        }
        setEmbed(data);
      })
      .catch(() => {
        if (!cancelled) setError('Erro ao carregar vídeo');
      });
    return () => {
      cancelled = true;
    };
  }, [tutorialId]);

  // Initialize Plyr or Bunny iframe based on provider
  useEffect(() => {
    if (!embed) return;

    // Provider: Bunny → keep iframe + postMessage listener (legacy compat)
    if (embed.provider === 'bunny') {
      return; // iframe rendered below + listener in next effect
    }

    // Provider: Supabase → use HTML5 <video> with Plyr
    const video = videoRef.current;
    if (!video) return;

    // Determine initial seek target: deep-link initialT > resume position > 0
    const seekTarget =
      typeof initialT === 'number' && initialT > 0
        ? initialT
        : embed.resume?.positionSec && !embed.resume?.completed
          ? embed.resume.positionSec
          : 0;

    const isHls = embed.url.includes('.m3u8') || embed.url.includes('application/x-mpegURL');

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({ maxBufferLength: 30 });
      hls.loadSource(embed.url);
      hls.attachMedia(video);
      hlsRef.current = hls;
    } else {
      video.src = embed.url;
    }

    const plyr = new Plyr(video, {
      controls: [
        'play-large',
        'rewind',
        'play',
        'fast-forward',
        'progress',
        'current-time',
        'duration',
        'mute',
        'volume',
        'captions',
        'settings',
        'pip',
        'fullscreen',
      ],
      settings: ['captions', 'quality', 'speed'],
      speed: { selected: 1, options: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] },
      captions: { active: embed.hasVtt, language: 'pt', update: true },
      seekTime: 10,
      tooltips: { controls: true, seek: true },
      keyboard: { focused: true, global: false },
      ratio: '16:9',
    });
    playerRef.current = plyr;

    // Seek to resume/initialT once metadata loaded
    const onReady = () => {
      if (seekTarget > 0) {
        try { plyr.currentTime = seekTarget; } catch { /* noop */ }
      }
    };
    plyr.on('loadedmetadata', onReady);

    // Progress reporting
    const reportProgress = (sec: number, position: number, finished = false) => {
      lastReportedSec.current = sec;
      lastReportedAt.current = Date.now();
      fetch('/api/academy/views/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tutorialId,
          watchedSec: sec,
          positionSec: position,
          source: 'storage_progress',
        }),
      })
        .then(async (r) => {
          if (!finished) return null;
          const data = await r.json();
          if (data?.tokenAwarded) {
            // Lightweight toast via custom event (caller handles UI)
            window.dispatchEvent(new CustomEvent('apex:tutorial-completed', {
              detail: { tokenAwarded: data.tokenAwarded, achievementsUnlocked: data.achievementsUnlocked },
            }));
          }
          return data;
        })
        .catch(() => { /* best-effort */ });
    };

    const onTimeUpdate = () => {
      const current = plyr.currentTime ?? 0;
      onChapterChange?.(current);
      const now = Date.now();
      const sinceLast = now - lastReportedAt.current;
      if (sinceLast >= PROGRESS_REPORT_INTERVAL_MS && current > lastReportedSec.current) {
        reportProgress(Math.floor(current), Math.floor(current));
      }
    };
    const onEnded = () => {
      reportProgress(Math.floor(plyr.duration ?? duration_sec), 0, true);
    };
    plyr.on('timeupdate', onTimeUpdate);
    plyr.on('ended', onEnded);

    // Q&A trigger: long-press pause OR keyboard "?"
    const onPause = () => {
      // ignore initial pre-play "pause"
      if ((plyr.currentTime ?? 0) < 1) return;
      setQnaTimestamp(Math.floor(plyr.currentTime ?? 0));
    };
    plyr.on('pause', onPause);

    return () => {
      plyr.off('loadedmetadata', onReady);
      plyr.off('timeupdate', onTimeUpdate);
      plyr.off('ended', onEnded);
      plyr.off('pause', onPause);
      try { plyr.destroy(); } catch { /* noop */ }
      playerRef.current = null;
      if (hlsRef.current) {
        try { hlsRef.current.destroy(); } catch { /* noop */ }
        hlsRef.current = null;
      }
    };
  }, [embed, tutorialId, duration_sec, initialT, onChapterChange]);

  // Bunny iframe postMessage handler (legacy compat)
  useEffect(() => {
    if (embed?.provider !== 'bunny') return;
    function onMessage(e: MessageEvent) {
      if (
        !e.origin.includes('mediadelivery.net') &&
        !e.origin.includes('bunnycdn.com') &&
        !e.origin.includes('b-cdn.net')
      ) return;
      const data = e.data;
      if (!data || typeof data !== 'object') return;
      const msg = data as Record<string, unknown>;
      const event = typeof msg.event === 'string' ? msg.event : '';
      const currentTime = typeof msg.currentTime === 'number' ? msg.currentTime
        : typeof msg.position === 'number' ? msg.position
        : null;
      if (currentTime === null) return;
      onChapterChange?.(currentTime);

      const now = Date.now();
      const sinceLast = now - lastReportedAt.current;
      const enoughTime = sinceLast >= PROGRESS_REPORT_INTERVAL_MS;
      const finished = event === 'ended' || event === 'finished';
      if (finished || (enoughTime && currentTime > lastReportedSec.current)) {
        lastReportedSec.current = currentTime;
        lastReportedAt.current = now;
        fetch('/api/academy/views/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tutorialId,
            watchedSec: currentTime,
            source: 'client_progress',
          }),
        }).catch(() => { /* best-effort */ });
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [embed, tutorialId, onChapterChange]);

  // Keyboard shortcut: "?" opens Q&A
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '?' && !qnaOpen) {
        e.preventDefault();
        const t = playerRef.current?.currentTime ?? 0;
        setQnaTimestamp(Math.floor(t));
        setQnaOpen(true);
        playerRef.current?.pause();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qnaOpen]);

  if (error) {
    return (
      <div className="aspect-video w-full flex items-center justify-center bg-[var(--material-control,rgba(255,255,255,0.04))] rounded-lg">
        <p className="text-text-muted text-sm">{error}</p>
      </div>
    );
  }
  if (!embed) {
    return <div className="aspect-video w-full bg-[var(--material-control,rgba(255,255,255,0.04))] rounded-lg animate-pulse" />;
  }

  // VTT track URL (subtitles served same-origin via API; fallback to inline if needed)
  const vttTrackUrl = embed.hasVtt ? `/api/academy/vtt/${tutorialId}` : null;

  return (
    <div className="relative aspect-video w-full">
      {embed.provider === 'supabase' ? (
        <video
          ref={videoRef}
          className="w-full h-full rounded-lg bg-black"
          poster={embed.thumbnailUrl ?? undefined}
          crossOrigin="anonymous"
          playsInline
        >
          {vttTrackUrl && (
            <track
              kind="subtitles"
              srcLang="pt"
              label="Português"
              src={vttTrackUrl}
              default
            />
          )}
        </video>
      ) : (
        <iframe
          ref={iframeRef}
          src={
            initialT && initialT > 0
              ? `${embed.url}${embed.url.includes('?') ? '&' : '?'}t=${initialT}`
              : embed.url
          }
          title="Tutorial"
          className="w-full h-full rounded-lg"
          allow="accelerometer; gyroscope; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      )}

      {/* Floating action buttons */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
        <button
          onClick={async () => {
            if (shareState !== 'idle') return;
            setShareState('sharing');
            const shareCardUrl = `${window.location.origin}/api/academy/share-card/${tutorialId}`;
            const tutorialUrl = window.location.href.split('?')[0];
            const shareData = {
              title: tutorialTitle ?? 'Apex Academy',
              text: `Acabei de assistir: ${tutorialTitle ?? 'Tutorial Apex'}`,
              url: tutorialUrl,
            };
            try {
              if (typeof navigator.share === 'function') {
                await navigator.share(shareData);
                setShareState('idle');
              } else {
                await navigator.clipboard.writeText(`${shareData.text}\n${tutorialUrl}\n\nShare image: ${shareCardUrl}`);
                setShareState('copied');
                setTimeout(() => setShareState('idle'), 2000);
              }
            } catch {
              setShareState('idle');
            }
          }}
          title="Compartilhar tutorial"
          aria-label="Compartilhar"
          className="rounded-full bg-black/60 backdrop-blur-md border border-white/20 p-1.5 text-white inline-flex items-center justify-center hover:bg-black/80 transition-colors"
        >
          {shareState === 'copied' ? <Check className="size-4" /> : <Share2 className="size-4" />}
        </button>
        <button
          onClick={() => {
            const t = playerRef.current?.currentTime ?? 0;
            setQnaTimestamp(Math.floor(t));
            playerRef.current?.pause();
            setQnaOpen(true);
          }}
          title="Perguntar ao Apex (?)"
          className="rounded-full bg-black/60 backdrop-blur-md border border-brand-primary/40 px-3 py-1.5 text-xs font-semibold text-brand-primary inline-flex items-center gap-1.5 hover:bg-black/80 transition-colors"
        >
          <Sparkles className="size-3" />
          Perguntar ao Apex
        </button>
      </div>

      <QnAOverlay
        open={qnaOpen}
        tutorialId={tutorialId}
        tutorialTitle={tutorialTitle ?? ''}
        timestampSec={qnaTimestamp}
        onClose={() => setQnaOpen(false)}
      />
    </div>
  );
}
