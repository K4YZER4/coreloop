'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import type { ParteCurso } from '@coreloop/schema';
import { shuffleArray } from '@/lib/shuffle';

type OrdenarPasosParte = Extract<ParteCurso, { tipo: 'ORDENAR_PASOS' }>;

interface OrdenarPasosCardProps {
  parte: OrdenarPasosParte;
  onAttempt: (isCorrect: boolean) => void;
  onSolved: () => void;
}

export function OrdenarPasosCard({
  parte,
  onAttempt,
  onSolved,
}: OrdenarPasosCardProps) {
  const { prompt, correctOrder, wrongFeedback, explanation } = parte.payload;
  const [steps, setSteps] = useState<string[]>(correctOrder);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');

  useEffect(() => {
    let next = shuffleArray(correctOrder);
    if (
      next.length > 1 &&
      next.every((item, idx) => item === correctOrder[idx])
    ) {
      next = [...next.slice(1), next[0]];
    }
    setSteps(next);
    setDragIndex(null);
    setStatus('idle');
  }, [correctOrder, parte.orden]);

  function moveStep(from: number, to: number) {
    if (status === 'correct') return;
    if (to < 0 || to >= steps.length || from === to) return;
    const next = [...steps];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setSteps(next);
    if (status === 'wrong') setStatus('idle');
  }

  function handleCheck() {
    if (status === 'correct') return;
    const isCorrect = steps.every((s, idx) => s === correctOrder[idx]);
    onAttempt(isCorrect);
    if (isCorrect) {
      setStatus('correct');
      onSolved();
    } else {
      setStatus('wrong');
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="inline-block rounded-full bg-[var(--slate)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text)]">
          Ordenar Flujo
        </span>
        <h2 className="text-lg font-bold leading-snug text-[var(--text)]">
          {prompt}
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Arrastra los pasos o usa las flechas ↑ ↓ para ordenarlos.
        </p>
      </div>

      <div className="space-y-2">
        {steps.map((step, idx) => (
          <div
            key={step}
            draggable={status !== 'correct'}
            onDragStart={() => setDragIndex(idx)}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragIndex !== null && dragIndex !== idx) {
                moveStep(dragIndex, idx);
                setDragIndex(idx);
              }
            }}
            onDragEnd={() => setDragIndex(null)}
            className={`flex items-center gap-2.5 rounded-xl border p-3 text-sm transition ${
              status === 'correct'
                ? 'border-[var(--success)]/60 bg-[var(--success)]/10'
                : dragIndex === idx
                  ? 'border-[var(--primary)] bg-[var(--slate)]/40'
                  : 'border-[var(--border)] bg-[var(--surface-elevated)]'
            }`}
          >
            <div className="flex shrink-0 cursor-grab items-center gap-1.5 text-[var(--text-muted)] touch-none">
              <GripVertical className="h-4 w-4" />
              <span className="w-4 font-mono text-xs font-bold text-[var(--primary)]">
                {idx + 1}
              </span>
            </div>

            <span className="flex-1 text-xs leading-snug text-[var(--text)] sm:text-sm">
              {step}
            </span>

            {status !== 'correct' && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveStep(idx, idx - 1)}
                  aria-label="Subir paso"
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1.5 text-[var(--text)] disabled:opacity-30 hover:border-[var(--primary)]"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === steps.length - 1}
                  onClick={() => moveStep(idx, idx + 1)}
                  aria-label="Bajar paso"
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1.5 text-[var(--text)] disabled:opacity-30 hover:border-[var(--primary)]"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {status !== 'correct' && (
        <button
          type="button"
          onClick={handleCheck}
          className="w-full rounded-xl border border-[var(--primary)] bg-[var(--primary)]/15 py-2.5 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white transition"
        >
          Comprobar orden
        </button>
      )}

      {status === 'wrong' && (
        <div className="rounded-xl border border-[var(--error)]/40 bg-[var(--error)]/10 p-3 text-xs leading-relaxed text-[var(--text)]">
          <strong className="block mb-1 text-[var(--error)]">
            El orden aún no es correcto:
          </strong>
          {wrongFeedback ?? 'Ajusta los pasos y vuelve a comprobar.'}
        </div>
      )}

      {status === 'correct' && (
        <div className="rounded-xl border border-[var(--success)]/40 bg-[var(--success)]/10 p-3.5 text-xs leading-relaxed text-[var(--text)] whitespace-pre-line">
          <strong className="block mb-1 text-[var(--success)]">
            ¡Orden perfecto!
          </strong>
          {explanation}
        </div>
      )}
    </div>
  );
}
