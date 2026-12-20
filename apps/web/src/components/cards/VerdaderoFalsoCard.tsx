'use client';

import { useEffect, useState } from 'react';
import type { ParteCurso } from '@coreloop/schema';

type VerdaderoFalsoParte = Extract<ParteCurso, { tipo: 'VERDADERO_FALSO' }>;

interface VerdaderoFalsoCardProps {
  parte: VerdaderoFalsoParte;
  onAttempt: (isCorrect: boolean) => void;
  onSolved: () => void;
}

export function VerdaderoFalsoCard({
  parte,
  onAttempt,
  onSolved,
}: VerdaderoFalsoCardProps) {
  const { statement, isTrue, wrongFeedback, explanation } = parte.payload;
  const [choice, setChoice] = useState<boolean | null>(null);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');

  useEffect(() => {
    setChoice(null);
    setStatus('idle');
  }, [parte.orden]);

  function handleAnswer(answer: boolean) {
    if (status === 'correct') return;
    setChoice(answer);
    const isCorrect = answer === isTrue;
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
          Mito vs Realidad
        </span>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-base font-semibold leading-relaxed text-[var(--text)]">
          “{statement}”
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'Verdadero', value: true },
          { label: 'Falso', value: false },
        ].map((btn) => {
          const isSelected = choice === btn.value;
          let style = 'border-[var(--border)] bg-[var(--surface-elevated)]';
          if (isSelected && status === 'correct') {
            style = 'border-[var(--success)] bg-[var(--success)]/20 text-[var(--success)]';
          } else if (isSelected && status === 'wrong') {
            style = 'border-[var(--error)] bg-[var(--error)]/20 text-[var(--error)]';
          }

          return (
            <button
              key={btn.label}
              type="button"
              onClick={() => handleAnswer(btn.value)}
              className={`rounded-xl border py-4 text-sm font-bold text-[var(--text)] transition active:scale-95 hover:border-[var(--primary)] ${style}`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>

      {status === 'wrong' && (
        <div className="rounded-xl border border-[var(--error)]/40 bg-[var(--error)]/10 p-3 text-xs leading-relaxed text-[var(--text)]">
          <strong className="block mb-1 text-[var(--error)]">
            Por qué no es esa:
          </strong>
          {wrongFeedback ?? 'Piénsalo de nuevo y selecciona la respuesta correcta.'}
        </div>
      )}

      {status === 'correct' && (
        <div className="rounded-xl border border-[var(--success)]/40 bg-[var(--success)]/10 p-3.5 text-xs leading-relaxed text-[var(--text)] whitespace-pre-line">
          <strong className="block mb-1 text-[var(--success)]">
            ¡Correcto! ({isTrue ? 'Verdadero' : 'Falso'})
          </strong>
          {explanation}
        </div>
      )}
    </div>
  );
}
