import { requirePortal } from '@/lib/auth/require';
import { WorkoutEditorPage } from './workout-editor-client';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ topic?: string; angle?: string }>;
}

export default async function Page({ searchParams }: PageProps) {
  await requirePortal('doctor');
  const params = await searchParams;
  const topic = cleanParam(params.topic);
  const angle = cleanParam(params.angle);
  return (
    <WorkoutEditorPage
      mode="professional"
      initial={topic || angle ? {
        title: topic,
        description: angle,
        tags: topic.toLowerCase().includes('constancia') || topic.toLowerCase().includes('constância')
          ? ['audience:hipertrofia']
          : [],
      } : undefined}
    />
  );
}

function cleanParam(value: string | undefined): string {
  return (value ?? '').trim().slice(0, 240);
}
