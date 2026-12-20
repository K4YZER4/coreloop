import { sampleCourseFixture, validateCourseInput } from '@coreloop/schema';
import { CoursePlayer } from '@/components/CoursePlayer';

export default function HomePage() {
  const validation = validateCourseInput(sampleCourseFixture);

  if (!validation.ok) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-8">
        <div className="rounded-2xl border border-[var(--error)]/40 bg-[var(--surface)] p-5 space-y-3">
          <h1 className="text-lg font-bold text-[var(--error)]">
            El curso no pasó la validación del contrato
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            CoreLoop rechazó este JSON antes de renderizarlo para proteger la sesión.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-xs text-[var(--text)]">
            {validation.errors.map((err, idx) => (
              <li key={idx} className="font-mono">
                <span className="text-[var(--primary)]">{err.path}</span>: {err.message}
              </li>
            ))}
          </ul>
        </div>
      </main>
    );
  }

  return <CoursePlayer course={validation.data} />;
}
