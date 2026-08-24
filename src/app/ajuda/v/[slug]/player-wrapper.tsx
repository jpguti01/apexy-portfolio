'use client';
import { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { TutorialPlayer } from '@/components/academy/tutorial-player';
import { ChapterList } from '@/components/academy/chapter-list';
import { QuizOverlay } from '@/components/academy/quiz-overlay';

type Chapter = { slug: string; title: string; start_sec: number };

type Props = {
  tutorialId: string;
  tutorialTitle?: string;
  duration_sec: number;
  chapters: Chapter[];
  initialT?: number;
};

export function TutorialPlayerWrapper({ tutorialId, tutorialTitle, duration_sec, chapters, initialT }: Props) {
  const [currentSec, setCurrentSec] = useState<number | undefined>(initialT);
  const [seekTrigger, setSeekTrigger] = useState(initialT ?? 0);
  const [quizOpen, setQuizOpen] = useState(false);

  useEffect(() => {
    function onCompleted() {
      // Aguarda 1.5s pra dar tempo do user ver "terminou" antes do quiz
      setTimeout(() => setQuizOpen(true), 1500);
    }
    window.addEventListener('apex:tutorial-completed', onCompleted);
    return () => window.removeEventListener('apex:tutorial-completed', onCompleted);
  }, []);

  return (
    <>
      <div className="grid md:grid-cols-[1fr,260px] gap-4">
        <TutorialPlayer
          key={seekTrigger /* re-mount to seek (simple approach) */}
          tutorialId={tutorialId}
          tutorialTitle={tutorialTitle}
          duration_sec={duration_sec}
          initialT={seekTrigger > 0 ? seekTrigger : undefined}
          onChapterChange={setCurrentSec}
        />
        {chapters.length > 0 ? (
          <aside className="apex-card p-3 space-y-3">
            <div>
              <h3 className="text-xs uppercase tracking-wider text-text-muted mb-2 font-semibold">Capítulos</h3>
              <ChapterList
                chapters={chapters}
                currentSec={currentSec}
                onSelect={(sec) => setSeekTrigger(sec || 0.001 /* always trigger remount */)}
              />
            </div>
            <button
              type="button"
              onClick={() => setQuizOpen(true)}
              className="w-full rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
            >
              <GraduationCap className="mr-1 inline size-3.5" />
              Fazer o quiz (+2 tokens)
            </button>
          </aside>
        ) : (
          <div />
        )}
      </div>
      <QuizOverlay
        open={quizOpen}
        tutorialId={tutorialId}
        tutorialTitle={tutorialTitle ?? ''}
        onClose={() => setQuizOpen(false)}
      />
    </>
  );
}
