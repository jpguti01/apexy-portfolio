import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body_md: string;
  cover_url: string | null;
  tags: string[];
  status: 'draft' | 'published' | 'archived';
  published_at: string | null;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface PublicBlogPost extends BlogPostRow {
  doctor_name: string;
  doctor_slug: string | null;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

export async function listOwnPosts(
  supabase: SupabaseClient<Database>,
  doctorId: string,
): Promise<BlogPostRow[]> {
  const { data } = await supabase
    .from('doctor_blog_posts')
    .select('id, slug, title, excerpt, body_md, cover_url, tags, status, published_at, view_count, created_at, updated_at')
    .eq('doctor_id', doctorId)
    .order('updated_at', { ascending: false });
  return (data ?? []) as BlogPostRow[];
}

export async function getOwnPostById(
  supabase: SupabaseClient<Database>,
  doctorId: string,
  id: string,
): Promise<BlogPostRow | null> {
  const { data } = await supabase
    .from('doctor_blog_posts')
    .select('id, slug, title, excerpt, body_md, cover_url, tags, status, published_at, view_count, created_at, updated_at')
    .eq('doctor_id', doctorId)
    .eq('id', id)
    .maybeSingle();
  return (data as BlogPostRow | null) ?? null;
}

export async function listPublishedByDoctor(
  supabase: SupabaseClient<Database>,
  doctorId: string,
  limit = 20,
): Promise<BlogPostRow[]> {
  const { data } = await supabase
    .from('doctor_blog_posts')
    .select('id, slug, title, excerpt, body_md, cover_url, tags, status, published_at, view_count, created_at, updated_at')
    .eq('doctor_id', doctorId)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(limit);
  return (data ?? []) as BlogPostRow[];
}

export async function getPublishedBySlug(
  supabase: SupabaseClient<Database>,
  doctorId: string,
  slug: string,
): Promise<BlogPostRow | null> {
  const { data } = await supabase
    .from('doctor_blog_posts')
    .select('id, slug, title, excerpt, body_md, cover_url, tags, status, published_at, view_count, created_at, updated_at')
    .eq('doctor_id', doctorId)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  return (data as BlogPostRow | null) ?? null;
}

export async function incrementViewCount(
  admin: SupabaseClient<Database>,
  postId: string,
): Promise<void> {
  // best-effort: race condition em counter eh aceitavel.
  const { data: row } = await admin
    .from('doctor_blog_posts')
    .select('view_count')
    .eq('id', postId)
    .maybeSingle();
  if (!row) return;
  await admin
    .from('doctor_blog_posts')
    .update({ view_count: (row.view_count ?? 0) + 1 })
    .eq('id', postId);
}
