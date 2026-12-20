'use client';

import { useEffect, useState } from 'react';
import type { ParteCurso } from '@coreloop/schema';
import { shuffleArray } from '@/lib/shuffle';

type EmparejarParte = Extract<ParteCurso, { tipo: 'EMPAREJAR' }>;

interface EmparejarCardProps {
  parte: EmparejarParte;
  onAttempt: (isCorrect: boolean) => void;
  onSolved: () => void;
}

export function EmparejarCard({
  parte,
  onAttempt,
  onSolved,
}: EmparejarCardProps) {
  const { prompt, pairs, wrongFeedback, explanation } = parte.payload;
  const [leftItems, setLeftItems] = useState<string[]>(() =>
    pairs.map((p) => p.left),
  );
  const [rightItems, setRightItems] = useState<string[]>(() =>
    pairs.map((p) => p.right),
  );
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedLefts, setMatchedLefts] = useState<Set<string>>(new Set());
  const [wrongPair, setWrongPair] = useState<string | null>(null);

  useEffect(() => {
    setLeftItems(shuffleArray(pairs.map((p) => p.left)));
    setRightItems(shuffleArray(pairs.map((p) => p.right)));
    setSelectedLeft(null);
    setMatchedLefts(new Set());
    setWrongPair(null);
  }, [pairs, parte.orden]);

  const allMatched = matchedLefts.size === pairs.length;

  function isRightMatched(rightText: string) {
    const pair = pairs.find((p) => p.right === rightText);
    return pair ? matchedLefts.has(pair.left) : false;
  }

  function handleRightTap(rightText: string) {
    if (!selectedLeft || isRightMatched(rightText)) return;
    const expected = pairs.find((p) => p.left === selectedLeft);
    const isCorrect = expected?.right === rightText;
    onAttempt(isCorrect);

    if (isCorrect) {
      const next = new Set(matchedLefts);
      next.add(selectedLeft);
      setMatchedLefts(next);
      setSelectedLeft(null);
      setWrongPair(null);
      if (next.size === pairs.length) {
        onSolved();
      }
    } else {
      setWrongPair(`${selectedLeft} ≠ ${rightText}`);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="inline-block rounded-full bg-[var(--slate)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text)]">
          Emparejar
        </span>
        <h2 className="text-lg font-bold leading-snug text-[var(--text)]">
          {prompt}
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Toca un concepto a la izquierda y luego su pareja a la derecha.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-2">
          {leftItems.map((left) => {
            const matched = matchedLefts.has(left);
            const selected = selectedLeft === left;
            return (
              <button
                key={left}
                type="button"
                disabled={matched}
                onClick={() => {
                  setSelectedLeft(left);
                  setWrongPair(null);
                }}
                className={`w-full rounded-xl border p-3 text-left text-xs font-semibold transition ${
                  matched
                    ? 'border-[var(--success)]/50 bg-[var(--success)]/15 text-[var(--success)] opacity-75'
                    : selected
                      ? 'border-[var(--primary)] bg-[var(--primary)]/20 text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text)] hover:border-[var(--primary)]'
                }`}
              >
                {left}
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          {rightItems.map((right) => {
            const matched = isRightMatched(right);
            return (
              <button
                key={right}
                type="button"
                disabled={matched || !selectedLeft}
                onClick={() => handleRightTap(right)}
                className={`w-full rounded-xl border p-3 text-left text-xs leading-snug transition ${
                  matched
                    ? 'border-[var(--success)]/50 bg-[var(--success)]/15 text-[var(--success)] opacity-75'
                    : selectedLeft
                      ? 'border-[var(--slate)] bg-[var(--surface-elevated)] text-[var(--text)] hover:border-[var(--primary)]'
                      : 'border-[var(--border)] bg-[var(--surface-elevated)]/60 text-[var(--text-muted)]'
                }`}
              >
                {right}
              </button>
            );
          })}
        </div>
      </div>

      {wrongPair && (
        <div className="rounded-xl border border-[var(--error)]/40 bg-[var(--error)]/10 p-3 text-xs leading-relaxed text-[var(--text)]">
          <strong className="block mb-1 text-[var(--error)]">
            No coinciden ({wrongPair}):
          </strong>
          {wrongFeedback ?? 'Intenta otra pareja.'}
        </div>
      )}

      {allMatched && (
        <div className="rounded-xl border border-[var(--success)]/40 bg-[var(--success)]/10 p-3.5 text-xs leading-relaxed text-[var(--text)] whitespace-pre-line">
          <strong className="block mb-1 text-[var(--success)]">
            ¡Todos emparejados! El porqué de cada uno:
          </strong>
          {explanation}
        </div>
      )}
    </div>
  );
}
