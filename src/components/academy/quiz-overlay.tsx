'use client';
import { useEffect, useState } from 'react';
import { Sparkles, Check, X, Loader2, Trophy } from 'lucide-react';

type Question = {
  question: string;
  options: string[];
};

type SubmitResult = {
  score: number;
  total: number;
  passed: boolean;
  passThreshold: number;
  correctIndices: number[];
  rationales: string[];
  tokenAwarded: number;
};

type Props = {
  open: boolean;
  tutorialId: string;
  tutorialTitle: string;
  onClose: () => void;
};

export function QuizOverlay({ open, tutorialId, tutorialTitle, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [sessionId, setSessionId] = useState<string>('');
  const [answers, setAnswers] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setQuestions(null);
      setAnswers([]);
      setResult(null);
      setError(null);
      setSessionId('');
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch('/api/academy/quiz/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tutorialId }),
    })
      .then((r) => r.json())
      .then((data: { questions?: Question[]; sessionId?: string; error?: string }) => {
        if (cancelled) return;
        if (data.error || !data.questions || !data.sessionId) {
          setError(data.error ?? 'Erro ao gerar quiz');
        } else {
          setQuestions(data.questions);
          setSessionId(data.sessionId);
          setAnswers(new Array(data.questions.length).fill(-1));
        }
      })
      .catch(() => { if (!cancelled) setError('Erro de rede'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [open, tutorialId]);

  async function submit() {
    if (!questions || submitting) return;
    if (answers.some((a) => a < 0)) {
      setError('Responda todas as perguntas antes de enviar');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/academy/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Erro ao enviar quiz');
      } else {
        setResult(data as SubmitResult);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'erro');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-[var(--material-card,#1a1a1f)] border border-[var(--color-border,rgba(255,255,255,0.1))] shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border,rgba(255,255,255,0.1))] sticky top-0 bg-[var(--material-card,#1a1a1f)] z-10">
          <div className="flex items-center gap-2">
            <Sparkles className="size-5 text-brand-primary" />
            <h2 className="font-syne text-lg font-bold">Quiz — {tutorialTitle.slice(0, 40)}{tutorialTitle.length > 40 ? '…' : ''}</h2>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="rounded-full p-2 hover:bg-white/5 text-text-muted">
            <X className="size-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {loading && (
            <div className="flex items-center gap-2 text-text-muted text-sm py-8 justify-center">
              <Loader2 className="size-4 animate-spin" /> Apex está gerando seu quiz...
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-400/10 border border-red-400/30 p-3 text-sm text-red-400">{error}</div>
          )}

          {questions && !result && (
            <>
              {questions.map((q, i) => (
                <div key={i} className="space-y-2">
                  <p className="text-sm font-semibold">
                    <span className="text-brand-primary">{i + 1}.</span> {q.question}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, j) => (
                      <button
                        key={j}
                        type="button"
                        onClick={() => {
                          const next = [...answers];
                          next[i] = j;
                          setAnswers(next);
                        }}
                        className={`w-full text-left rounded-xl border px-3 py-2.5 text-sm transition-colors ${
                          answers[i] === j
                            ? 'border-brand-primary bg-brand-primary/10 text-brand-primary'
                            : 'border-[var(--color-border,rgba(255,255,255,0.1))] bg-white/[0.02] hover:bg-white/5'
                        }`}
                      >
                        <span className="font-mono text-xs mr-2 opacity-60">{String.fromCharCode(65 + j)}.</span> {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button
                onClick={submit}
                disabled={submitting || answers.some((a) => a < 0)}
                className="w-full rounded-full bg-brand-primary px-4 py-3 text-sm font-semibold text-black disabled:opacity-40 inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Enviar respostas
              </button>
            </>
          )}

          {result && (
            <div className="space-y-4">
              <div
                className={`rounded-2xl border p-4 text-center ${
                  result.passed
                    ? 'bg-brand-primary/10 border-brand-primary/30'
                    : 'bg-white/5 border-[var(--color-border,rgba(255,255,255,0.1))]'
                }`}
              >
                <div className="flex items-center justify-center gap-2 mb-2">
                  {result.passed ? <Trophy className="size-6 text-brand-primary" /> : <X className="size-5 text-text-muted" />}
                  <span className="font-syne text-2xl font-bold">
                    {result.score} / {result.total}
                  </span>
                </div>
                <p className="text-sm">
                  {result.passed ? `Você passou! ` : `Você precisava de ${result.passThreshold} corretas. `}
                  {result.tokenAwarded > 0 && (
                    <span className="text-brand-primary font-semibold">+{result.tokenAwarded} tokens</span>
                  )}
                </p>
              </div>

              {questions && questions.map((q, i) => {
                const correct = result.correctIndices[i];
                const userAns = answers[i];
                const isRight = userAns === correct;
                return (
                  <div key={i} className="space-y-2 rounded-xl border border-[var(--color-border,rgba(255,255,255,0.1))] p-3">
                    <p className="text-sm font-semibold flex items-start gap-2">
                      {isRight ? <Check className="size-4 text-green-400 mt-0.5 shrink-0" /> : <X className="size-4 text-red-400 mt-0.5 shrink-0" />}
                      <span>{i + 1}. {q.question}</span>
                    </p>
                    <div className="text-xs text-text-muted pl-6">
                      <p>Sua resposta: <span className={isRight ? 'text-green-400' : 'text-red-400'}>{q.options[userAns]}</span></p>
                      {!isRight && (
                        <p>Correta: <span className="text-brand-primary">{q.options[correct]}</span></p>
                      )}
                      <p className="mt-1 italic">{result.rationales[i]}</p>
                    </div>
                  </div>
                );
              })}

              <button onClick={onClose} className="w-full rounded-full bg-white/10 px-4 py-3 text-sm font-semibold">
                Fechar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

