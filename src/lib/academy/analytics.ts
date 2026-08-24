import type { SupabaseClient } from '@supabase/supabase-js';
import { untyped } from '@/lib/supabase/untyped';

export type ChapterDropOff = {
  position: number;
  slug: string;
  title: string;
  start_sec: number;
  end_sec: number;
  reachedCount: number;     // quantos viewers chegaram a esse chapter
  reachedPct: number;       // % do total que chegou aqui
  droppedCount: number;     // quantos pararam DURANTE esse chapter
  droppedPct: number;       // % do total que parou nesse chapter
};

export type QnaInsight = {
  question: string;
  count: number;            // quantas vezes uma pergunta SIMILAR apareceu
  exampleAnswer: string;    // resposta do Apex pra uma das ocorrências
  avgTimestampSec: number;  // momento médio do vídeo onde foi perguntado
};

export type RecentViewer = {
  profileId: string;
  name: string | null;
  avatarUrl: string | null;
  maxPctWatched: number;
  completed: boolean;
  lastWatchedAt: string;
};

export type TutorialAnalytics = {
  totalViewers: number;
  totalCompletions: number;
  completionRate: number;
  totalQnaQuestions: number;
  chapterDropOff: ChapterDropOff[];
  topQnaInsights: QnaInsight[];
  recentViewers: RecentViewer[];
};

/**
 * Computa analytics drill-down de um tutorial: drop-off curve por chapter,
 * top Q&A questions (clustered por similaridade simples), recent viewers.
 *
 * Heurísticas:
 * - Drop-off: usa tutorial_views.max_pct_watched + tutorial_chapters pra calcular
 *   em qual chapter o paciente parou (pct → segundos → chapter range).
 * - Top Q&A: agrupa por shingles (primeira frase normalizada) — clustering leve
 *   sem embeddings. Ranqueia por count desc.
 * - Recent viewers: últimos 20 que assistiram, ordenados por last_watched_at.
 */
export async function getTutorialAnalytics(
  supabase: SupabaseClient,
  tutorialId: string,
  duration_sec: number,
): Promise<TutorialAnalytics> {
  const sbAny = untyped(supabase);

  // 1. Chapters
  const { data: chRows } = await sbAny
    .from('tutorial_chapters')
    .select('position, slug, title, start_sec, end_sec')
    .eq('tutorial_id', tutorialId)
    .order('position');
  const chapters = (chRows as { position: number; slug: string; title: string; start_sec: number; end_sec: number }[] | null) ?? [];

  // 2. Views — pegamos tudo pra calcular drop-off (cap em 1000 pra evitar peso em tutoriais virais)
  const { data: viewRows } = await sbAny
    .from('tutorial_views')
    .select('user_profile_id, max_pct_watched, completed_at, last_watched_at')
    .eq('tutorial_id', tutorialId)
    .order('last_watched_at', { ascending: false })
    .limit(1000);
  type ViewRow = { user_profile_id: string; max_pct_watched: number; completed_at: string | null; last_watched_at: string };
  const views = (viewRows as ViewRow[] | null) ?? [];

  const totalViewers = views.length;
  const totalCompletions = views.filter((v) => v.completed_at).length;
  const completionRate = totalViewers > 0 ? Math.round((totalCompletions / totalViewers) * 100) : 0;

  // 3. Drop-off por chapter
  // Pra cada view, computa em segundos onde parou (pct * duration / 100) e mapeia pro chapter.
  const chapterDropOff: ChapterDropOff[] = chapters.map((c) => ({
    position: c.position,
    slug: c.slug,
    title: c.title,
    start_sec: c.start_sec,
    end_sec: c.end_sec,
    reachedCount: 0,
    reachedPct: 0,
    droppedCount: 0,
    droppedPct: 0,
  }));

  if (chapters.length > 0 && duration_sec > 0) {
    for (const v of views) {
      const watchedSec = (v.max_pct_watched / 100) * duration_sec;
      for (const ch of chapterDropOff) {
        if (watchedSec >= ch.start_sec) ch.reachedCount++;
      }
      // Dropped chapter: aquele cujo end_sec NÃO foi alcançado mas start_sec foi
      for (const ch of chapterDropOff) {
        if (watchedSec >= ch.start_sec && watchedSec < ch.end_sec && !v.completed_at) {
          ch.droppedCount++;
          break;
        }
      }
    }
    for (const ch of chapterDropOff) {
      ch.reachedPct = totalViewers > 0 ? Math.round((ch.reachedCount / totalViewers) * 100) : 0;
      ch.droppedPct = totalViewers > 0 ? Math.round((ch.droppedCount / totalViewers) * 100) : 0;
    }
  }

  // 4. Top Q&A
  const { data: qnaRows } = await sbAny
    .from('tutorial_qna_logs')
    .select('question, answer, timestamp_sec')
    .eq('tutorial_id', tutorialId)
    .order('created_at', { ascending: false })
    .limit(300);
  type QnaRow = { question: string; answer: string; timestamp_sec: number };
  const qnas = (qnaRows as QnaRow[] | null) ?? [];
  const totalQnaQuestions = qnas.length;

  const clusters = new Map<string, { items: QnaRow[]; key: string }>();
  for (const q of qnas) {
    const key = clusterKey(q.question);
    if (!clusters.has(key)) clusters.set(key, { items: [], key });
    clusters.get(key)!.items.push(q);
  }
  const topQnaInsights: QnaInsight[] = Array.from(clusters.values())
    .map((cluster) => ({
      question: cluster.items[0].question,
      count: cluster.items.length,
      exampleAnswer: cluster.items[0].answer.slice(0, 280),
      avgTimestampSec: Math.round(
        cluster.items.reduce((a, b) => a + b.timestamp_sec, 0) / cluster.items.length
      ),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // 5. Recent viewers
  const recentProfileIds = views.slice(0, 20).map((v) => v.user_profile_id);
  const profileMap = new Map<string, { name: string | null; avatar_url: string | null }>();
  if (recentProfileIds.length > 0) {
    const { data: profileRows } = await sbAny
      .from('profiles')
      .select('id, name, avatar_url')
      .in('id', recentProfileIds);
    for (const p of (profileRows as { id: string; name: string | null; avatar_url: string | null }[] | null) ?? []) {
      profileMap.set(p.id, { name: p.name, avatar_url: p.avatar_url });
    }
  }
  const recentViewers: RecentViewer[] = views.slice(0, 20).map((v) => {
    const p = profileMap.get(v.user_profile_id) ?? { name: null, avatar_url: null };
    return {
      profileId: v.user_profile_id,
      name: p.name,
      avatarUrl: p.avatar_url,
      maxPctWatched: v.max_pct_watched,
      completed: !!v.completed_at,
      lastWatchedAt: v.last_watched_at,
    };
  });

  return {
    totalViewers,
    totalCompletions,
    completionRate,
    totalQnaQuestions,
    chapterDropOff,
    topQnaInsights,
    recentViewers,
  };
}

/**
 * Cluster key heurístico: primeira frase normalizada (lowercase + sem accents +
 * sem stopwords curtas + primeiras 4 palavras).
 * Pra perguntas iguais semanticamente mas com pequena variação, dá hit no mesmo cluster.
 */
export function clusterKey(question: string): string {
  const STOPWORDS = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'de', 'da', 'do', 'em', 'no', 'na', 'pra', 'pro', 'que', 'é', 'se', 'pra', 'por', 'com']);
  return question
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOPWORDS.has(w))
    .slice(0, 4)
    .join(' ');
}
