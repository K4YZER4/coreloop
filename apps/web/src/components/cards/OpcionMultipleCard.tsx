'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { ParteCurso } from '@coreloop/schema';
import { shuffleArray } from '@/lib/shuffle';

type OpcionMultipleParte = Extract<ParteCurso, { tipo: 'OPCION_MULTIPLE' }>;

interface OpcionMultipleCardProps {
  parte: OpcionMultipleParte;
  onAttempt: (isCorrect: boolean) => void;
  onSolved: () => void;
}

export function OpcionMultipleCard({
  parte,
  onAttempt,
  onSolved,
}: OpcionMultipleCardProps) {
  const { question, options, explanation } = parte.payload;
  const [shuffled, setShuffled] = useState(options);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');

  useEffect(() => {
    setShuffled(shuffleArray(options));
    setSelectedIdx(null);
    setStatus('idle');
  }, [options, parte.orden]);

  function handleSelect(index: number) {
    if (status === 'correct') return;
    setSelectedIdx(index);
    const chosen = shuffled[index];
    onAttempt(chosen.isCorrect);
    if (chosen.isCorrect) {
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
          Escenario
        </span>
        <h2 className="text-lg font-bold leading-snug text-[var(--text)]">
          {question}
        </h2>
      </div>

      <div className="space-y-2.5">
        {shuffled.map((opt, idx) => {
          const isSelected = selectedIdx === idx;
          let borderClass = 'border-[var(--border)] bg-[var(--surface-elevated)]';
          if (isSelected && status === 'correct') {
            borderClass = 'border-[var(--success)] bg-[var(--success)]/15';
          } else if (isSelected && status === 'wrong') {
            borderClass = 'border-[var(--error)] bg-[var(--error)]/15';
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelect(idx)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left text-sm font-medium text-[var(--text)] transition active:scale-[0.99] hover:border-[var(--primary)] ${borderClass}`}
            >
              <span>{opt.text}</span>
              {isSelected && status === 'correct' && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--success)]" />
              )}
              {isSelected && status === 'wrong' && (
                <XCircle className="h-5 w-5 shrink-0 text-[var(--error)]" />
              )}
            </button>
          );
        })}
      </div>

      {status === 'wrong' && (
        <div className="rounded-xl border border-[var(--error)]/40 bg-[var(--error)]/10 p-3 text-xs leading-relaxed text-[var(--text)]">
          <strong className="block mb-1 text-[var(--error)]">
            Por qué no es esa:
          </strong>
          {selectedIdx !== null && shuffled[selectedIdx]?.feedback
            ? shuffled[selectedIdx].feedback
            : 'Piensa en el escenario e inténtalo de nuevo.'}
        </div>
      )}

      {status === 'correct' && (
        <div className="rounded-xl border border-[var(--success)]/40 bg-[var(--success)]/10 p-3.5 text-xs leading-relaxed text-[var(--text)] whitespace-pre-line">
          <strong className="block mb-1 text-[var(--success)]">
            ¡Correcto! Por qué funciona:
          </strong>
          {selectedIdx !== null && shuffled[selectedIdx]?.feedback
            ? `${shuffled[selectedIdx].feedback}\n\n${explanation}`
            : explanation}
        </div>
      )}
    </div>
  );
}
