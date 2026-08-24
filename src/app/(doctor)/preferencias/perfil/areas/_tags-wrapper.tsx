'use client';

import { TagsBlock } from '@/components/doctor/conta/profile-editor/tags-block';
import { useState } from 'react';
import { useSaveStatus } from '../../_components/save-provider';

export function TagsBlockWrapper(props: {
  available: { slug: string; label: string; emoji: string | null }[];
  selected: string[];
}) {
  const { setStatus } = useSaveStatus();
  const [tags, setTags] = useState(props.selected);

  async function save(newSlugs: string[]) {
    setTags(newSlugs);
    setStatus('saving');
    try {
      const res = await fetch('/api/doctor-settings/tags', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag_slugs: newSlugs }),
      });
      if (!res.ok) throw new Error(((await res.json()) as { error?: string }).error ?? 'Erro');
      setStatus('saved');
    } catch (e) {
      setStatus('error', { error: e instanceof Error ? e.message : 'Erro', retry: () => save(newSlugs) });
    }
  }

  return <TagsBlock available={props.available} selected={tags} onChange={save} />;
}
