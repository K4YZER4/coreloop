'use client';

import { useEffect, useState } from 'react';
import { Bug } from 'lucide-react';
import type { ParteCurso } from '@coreloop/schema';

type CazaBugParte = Extract<ParteCurso, { tipo: 'CAZA_BUG' }>;

interface CazaBugCardProps {
  parte: CazaBugParte;
  onAttempt: (isCorrect: boolean) => void;
  onSolved: () => void;
}

export function CazaBugCard({ parte, onAttempt, onSolved }: CazaBugCardProps) {
  const { prompt, language, code, bugLine, wrongFeedback, explanation } =
    parte.payload;
  const lines = code.split(/\r?\n/);
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');

  useEffect(() => {
    setSelectedLine(null);
    setStatus('idle');
  }, [parte.orden]);

  function handleLineTap(lineNumber: number) {
    if (status === 'correct') return;
    setSelectedLine(lineNumber);
    const isCorrect = lineNumber === bugLine;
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
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--slate)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text)]">
          <Bug className="h-3 w-3 text-[var(--primary)]" />
          Caza el Bug
        </span>
        <h2 className="text-lg font-bold leading-snug text-[var(--text)]">
          {prompt}
        </h2>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-[11px] font-mono text-[var(--text-muted)]">
          <span className="uppercase">{language}</span>
          <span>Toca la línea con el bug</span>
        </div>

        <div className="divide-y divide-[var(--border)]/40 overflow-x-auto">
          {lines.map((line, index) => {
            const lineNum = index + 1;
            const isSelected = selectedLine === lineNum;
            let rowBg = 'hover:bg-[var(--slate)]/30';
            if (isSelected && status === 'correct') {
              rowBg = 'bg-[var(--success)]/20';
            } else if (isSelected && status === 'wrong') {
              rowBg = 'bg-[var(--error)]/20';
            }

            return (
              <button
                key={lineNum}
                type="button"
                onClick={() => handleLineTap(lineNum)}
                className={`flex w-full items-start gap-3 px-3 py-2.5 text-left font-mono text-xs transition ${rowBg}`}
              >
                <span className="w-5 shrink-0 select-none text-right text-[var(--text-muted)]">
                  {lineNum}
                </span>
                <code className="whitespace-pre text-[var(--text)]">
                  {line || ' '}
                </code>
              </button>
            );
          })}
        </div>
      </div>

      {status === 'wrong' && (
        <div className="rounded-xl border border-[var(--error)]/40 bg-[var(--error)]/10 p-3 text-xs leading-relaxed text-[var(--text)]">
          <strong className="block mb-1 text-[var(--error)]">
            Esa línea ({selectedLine}) no es la causa raíz:
          </strong>
          {wrongFeedback ?? 'Revisa el flujo e intenta otra línea.'}
        </div>
      )}

      {status === 'correct' && (
        <div className="rounded-xl border border-[var(--success)]/40 bg-[var(--success)]/10 p-3.5 text-xs leading-relaxed text-[var(--text)] whitespace-pre-line">
          <strong className="block mb-1 text-[var(--success)]">
            ¡Bug encontrado en la línea {bugLine}!
          </strong>
          {explanation}
        </div>
      )}
    </div>
  );
}
