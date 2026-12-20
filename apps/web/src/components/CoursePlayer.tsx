'use client';

import { useCallback, useMemo, useState } from 'react';
import { Award, ChevronRight, Flame, RotateCcw, SkipForward } from 'lucide-react';
import type { CourseInput, EstadoProgreso } from '@coreloop/schema';
import { LecturaCard } from './cards/LecturaCard';
import { OpcionMultipleCard } from './cards/OpcionMultipleCard';
import { CazaBugCard } from './cards/CazaBugCard';
import { OrdenarPasosCard } from './cards/OrdenarPasosCard';
import { CompletarHuecoCard } from './cards/CompletarHuecoCard';
import { EmparejarCard } from './cards/EmparejarCard';
import { VerdaderoFalsoCard } from './cards/VerdaderoFalsoCard';

interface CoursePlayerProps {
  course: CourseInput;
}

export function CoursePlayer({ course }: CoursePlayerProps) {
  const orderedParts = useMemo(
    () => [...course.partes].sort((a, b) => a.orden - b.orden),
    [course.partes],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [canContinue, setCanContinue] = useState(false);
  const [finished, setFinished] = useState(false);
  const [progressMap, setProgressMap] = useState<Record<number, EstadoProgreso>>(
    () =>
      Object.fromEntries(orderedParts.map((p) => [p.orden, 'PENDIENTE'])),
  );
  const [mistakesByOrder, setMistakesByOrder] = useState<Record<number, number>>(
    {},
  );

  const currentPart = orderedParts[currentIndex];
  const total = orderedParts.length;
  const progressPercent = finished
    ? 100
    : Math.round(((currentIndex + (canContinue ? 1 : 0)) / total) * 100);

  function stopTts() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  const markSolved = useCallback(() => {
    setCanContinue(true);
    setProgressMap((prev) => ({
      ...prev,
      [orderedParts[currentIndex].orden]: 'COMPLETADO',
    }));
  }, [currentIndex, orderedParts]);

  const handleAttempt = useCallback(
    (isCorrect: boolean) => {
      if (!isCorrect) {
        const order = orderedParts[currentIndex].orden;
        setMistakesByOrder((prev) => ({
          ...prev,
          [order]: (prev[order] ?? 0) + 1,
        }));
      }
    },
    [currentIndex, orderedParts],
  );

  function advance(statusOverride?: EstadoProgreso) {
    stopTts();
    if (statusOverride) {
      setProgressMap((prev) => ({
        ...prev,
        [currentPart.orden]: statusOverride,
      }));
    }

    if (currentIndex + 1 >= total) {
      setFinished(true);
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setCanContinue(false);
  }

  function restartCourse() {
    stopTts();
    setCurrentIndex(0);
    setCanContinue(false);
    setFinished(false);
    setProgressMap(
      Object.fromEntries(orderedParts.map((p) => [p.orden, 'PENDIENTE'])),
    );
    setMistakesByOrder({});
  }

  if (finished) {
    const completedCount = Object.values(progressMap).filter(
      (s) => s === 'COMPLETADO',
    ).length;
    const skippedCount = Object.values(progressMap).filter(
      (s) => s === 'SALTADO',
    ).length;
    const interactiveParts = orderedParts.filter((p) => p.tipo !== 'LECTURA');
    const cleanFirstTry = interactiveParts.filter(
      (p) =>
        progressMap[p.orden] === 'COMPLETADO' && (mistakesByOrder[p.orden] ?? 0) === 0,
    ).length;
    const accuracy =
      interactiveParts.length > 0
        ? Math.round((cleanFirstTry / interactiveParts.length) * 100)
        : 100;

    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-8">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center space-y-5 shadow-xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--primary)]/20 text-[var(--primary)]">
            <Award className="h-9 w-9" />
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-[var(--text)]">
              ¡Curso completado!
            </h1>
            <p className="text-sm text-[var(--text-muted)]">{course.nombre}</p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <div className="text-lg font-bold text-[var(--success)]">
                {completedCount}/{total}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Completadas
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <div className="text-lg font-bold text-[var(--primary)]">
                {accuracy}%
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Al 1er intento
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <div className="text-lg font-bold text-[var(--text)]">
                {skippedCount}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Saltadas
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={restartCourse}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] py-3.5 text-sm font-bold text-white hover:bg-[var(--primary-hover)] transition"
          >
            <RotateCcw className="h-4 w-4" />
            Practicar de nuevo
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-6 pt-4">
      {/* Header & Progress Bar */}
      <header className="mb-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Flame className="h-5 w-5 shrink-0 text-[var(--primary)]" />
            <span className="truncate text-sm font-bold text-[var(--text)]">
              CoreLoop
            </span>
          </div>
          <span className="shrink-0 font-mono text-xs text-[var(--text-muted)]">
            {currentIndex + 1} / {total}
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]">
          <div
            className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <p className="truncate text-xs text-[var(--text-muted)]">
          {course.nombre} · ~{course.tiempoTotalMin} min
        </p>
      </header>

      {/* Active Card Surface */}
      <section className="flex-1 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-lg">
        {currentPart.tipo === 'LECTURA' && (
          <LecturaCard parte={currentPart} onComplete={markSolved} />
        )}
        {currentPart.tipo === 'OPCION_MULTIPLE' && (
          <OpcionMultipleCard
            parte={currentPart}
            onAttempt={handleAttempt}
            onSolved={markSolved}
          />
        )}
        {currentPart.tipo === 'CAZA_BUG' && (
          <CazaBugCard
            parte={currentPart}
            onAttempt={handleAttempt}
            onSolved={markSolved}
          />
        )}
        {currentPart.tipo === 'ORDENAR_PASOS' && (
          <OrdenarPasosCard
            parte={currentPart}
            onAttempt={handleAttempt}
            onSolved={markSolved}
          />
        )}
        {currentPart.tipo === 'COMPLETAR_HUECO' && (
          <CompletarHuecoCard
            parte={currentPart}
            onAttempt={handleAttempt}
            onSolved={markSolved}
          />
        )}
        {currentPart.tipo === 'EMPAREJAR' && (
          <EmparejarCard
            parte={currentPart}
            onAttempt={handleAttempt}
            onSolved={markSolved}
          />
        )}
        {currentPart.tipo === 'VERDADERO_FALSO' && (
          <VerdaderoFalsoCard
            parte={currentPart}
            onAttempt={handleAttempt}
            onSolved={markSolved}
          />
        )}
      </section>

      {/* Bottom Action Bar */}
      <footer className="mt-4 flex items-center gap-2.5">
        {currentPart.tipo !== 'LECTURA' && !canContinue && (
          <button
            type="button"
            onClick={() => advance('SALTADO')}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-xs font-semibold text-[var(--text-muted)] hover:border-[var(--slate)] hover:text-[var(--text)] transition"
          >
            <SkipForward className="h-4 w-4" />
            Saltar
          </button>
        )}

        <button
          type="button"
          disabled={!canContinue}
          onClick={() => advance()}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] py-3.5 text-sm font-bold text-white transition hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:bg-[var(--slate)]/50 disabled:text-[var(--text-muted)]"
        >
          <span>{currentIndex + 1 === total ? 'Finalizar' : 'Continuar'}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </footer>
    </main>
  );
}
