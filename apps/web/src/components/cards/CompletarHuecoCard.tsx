'use client';

import { useEffect, useState } from 'react';
import type { ParteCurso } from '@coreloop/schema';
import { shuffleArray } from '@/lib/shuffle';

type CompletarHuecoParte = Extract<ParteCurso, { tipo: 'COMPLETAR_HUECO' }>;

interface CompletarHuecoCardProps {
  parte: CompletarHuecoParte;
  onAttempt: (isCorrect: boolean) => void;
  onSolved: () => void;
}

export function CompletarHuecoCard({
  parte,
  onAttempt,
  onSolved,
}: CompletarHuecoCardProps) {
  const { prompt, template, options, explanation } = parte.payload;
  const [shuffled, setShuffled] = useState(options);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');

  const [beforeBlank, afterBlank] = template.split('___');

  useEffect(() => {
    setShuffled(shuffleArray(options));
    setSelectedIdx(null);
    setStatus('idle');
  }, [options, parte.orden]);

  function handleChipTap(index: number) {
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

  const chosenText =
    selectedIdx !== null ? shuffled[selectedIdx]?.text : null;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="inline-block rounded-full bg-[var(--slate)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text)]">
          Completar Hueco
        </span>
        <h2 className="text-lg font-bold leading-snug text-[var(--text)]">
          {prompt}
        </h2>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 font-mono text-xs leading-relaxed text-[var(--text)] sm:text-sm">
        <span>{beforeBlank}</span>
        <span
          className={`mx-1 inline-block rounded-md border px-2 py-0.5 font-bold ${
            status === 'correct'
              ? 'border-[var(--success)] bg-[var(--success)]/20 text-[var(--success)]'
              : status === 'wrong'
                ? 'border-[var(--error)] bg-[var(--error)]/20 text-[var(--error)]'
                : 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]'
          }`}
        >
          {chosenText ?? '___'}
        </span>
        <span>{afterBlank}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {shuffled.map((opt, idx) => {
          const isSelected = selectedIdx === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleChipTap(idx)}
              className={`rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition active:scale-95 ${
                isSelected && status === 'correct'
                  ? 'border-[var(--success)] bg-[var(--success)]/20 text-[var(--success)]'
                  : isSelected && status === 'wrong'
                    ? 'border-[var(--error)] bg-[var(--error)]/20 text-[var(--error)]'
                    : 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text)] hover:border-[var(--primary)]'
              }`}
            >
              {opt.text}
            </button>
          );
        })}
      </div>

      {status === 'wrong' && (
        <div className="rounded-xl border border-[var(--error)]/40 bg-[var(--error)]/10 p-3 text-xs leading-relaxed text-[var(--text)]">
          <strong className="block mb-1 text-[var(--error)]">
            Por qué no encaja:
          </strong>
          {selectedIdx !== null && shuffled[selectedIdx]?.feedback
            ? shuffled[selectedIdx].feedback
            : 'Prueba con otra ficha.'}
        </div>
      )}

      {status === 'correct' && (
        <div className="rounded-xl border border-[var(--success)]/40 bg-[var(--success)]/10 p-3.5 text-xs leading-relaxed text-[var(--text)] whitespace-pre-line">
          <strong className="block mb-1 text-[var(--success)]">
            ¡Exacto! Por qué es correcta:
          </strong>
          {selectedIdx !== null && shuffled[selectedIdx]?.feedback
            ? `${shuffled[selectedIdx].feedback}\n\n${explanation}`
            : explanation}
        </div>
      )}
    </div>
  );
}
