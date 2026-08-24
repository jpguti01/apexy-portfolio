export type Audience = 'patient' | 'doctor' | 'both';
export type TutorialKind = 'long_form' | 'quick_tip';
export type RequiredTier = 'free' | 'pro' | 'master';

export type Tutorial = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  kind: TutorialKind;
  audience: Audience;
  keywords: string[];
  route_match: string[];
  is_essential: boolean;
  // Legacy Bunny.net (nullable agora)
  bunny_video_id: string | null;
  bunny_thumbnail_url: string | null;
  // Supabase Storage (preferred)
  video_path: string | null;
  video_mime: string | null;
  video_size_bytes: number | null;
  thumbnail_path: string | null;
  // IA features
  transcript_text: string | null;
  transcript_lang: string | null;
  transcript_vtt: string | null;
  qna_enabled: boolean;
  // Ownership + access
  doctor_id: string | null;
  required_tier: RequiredTier;
  // Counters
  duration_sec: number;
  view_count: number;
  completion_count: number;
  // Lifecycle
  published_at: string | null;
  archived_at: string | null;
};

export type TutorialChapter = {
  id: string;
  tutorial_id: string;
  title: string;
  slug: string;
  start_sec: number;
  end_sec: number;
  position: number;
};

export type TutorialView = {
  id: string;
  user_profile_id: string;
  tutorial_id: string;
  max_pct_watched: number;
  last_position_sec: number;
  completed_at: string | null;
  last_watched_at: string;
  source: 'bunny_webhook' | 'client_progress' | 'storage_progress';
};

export type SearchResult =
  | {
      found: true;
      kind: 'tutorial' | 'chapter';
      tutorial_slug: string;
      chapter_slug?: string;
      deep_link: string;            // /ajuda/v/[slug]?t=<sec>
      title: string;                // chapter title if chapter, else tutorial title
      duration_sec: number;         // chapter duration if chapter, else tutorial duration
      preview_thumbnail?: string | null;
    }
  | {
      found: false;
      fallback_message: string;
    };

export type TutorialQnaLog = {
  id: string;
  tutorial_id: string;
  user_profile_id: string;
  timestamp_sec: number;
  question: string;
  answer: string;
  context_chunk: string | null;
  model_used: string | null;
  tokens_in: number | null;
  tokens_out: number | null;
  helpful: boolean | null;
  created_at: string;
};
