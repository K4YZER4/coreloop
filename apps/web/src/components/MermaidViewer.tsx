'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, Maximize2, X } from 'lucide-react';

interface MermaidViewerProps {
  chart: string;
}

export function MermaidViewer({ chart }: MermaidViewerProps) {
  const uniqueId = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function renderDiagram() {
      setRenderError(null);
      setSvgMarkup(null);
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'base',
          themeVariables: {
            darkMode: true,
            background: '#162228',
            primaryColor: '#315762',
            primaryTextColor: '#EFEFEF',
            primaryBorderColor: '#E9631A',
            lineColor: '#A8BDC4',
            secondaryColor: '#1D2E36',
            tertiaryColor: '#0F171A',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          },
        });

        const { svg } = await mermaid.render(`coreloop-mermaid-${uniqueId}`, chart);
        if (!cancelled) {
          setSvgMarkup(svg);
        }
      } catch (err) {
        if (!cancelled) {
          setRenderError(
            err instanceof Error
              ? err.message
              : 'No se pudo renderizar este diagrama Mermaid.',
          );
        }
      }
    }

    void renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [chart, uniqueId]);

  useEffect(() => {
    if (!svgMarkup) return;
    if (containerRef.current) {
      containerRef.current.innerHTML = svgMarkup;
    }
    if (zoomOpen && modalRef.current) {
      modalRef.current.innerHTML = svgMarkup;
    }
  }, [svgMarkup, zoomOpen]);

  if (renderError) {
    return (
      <div className="rounded-xl border border-[var(--error)]/40 bg-[var(--bg)] p-3 text-xs text-[var(--text-muted)] space-y-1">
        <div className="flex items-center gap-2 font-semibold text-[var(--error)]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Diagrama no disponible (sintaxis inválida)</span>
        </div>
        <p>Puedes continuar con la lección normalmente.</p>
      </div>
    );
  }

  return (
    <>
      <div className="relative rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
        <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span className="font-medium uppercase tracking-wider text-[10px]">
            Diagrama
          </span>
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] text-[var(--text)] hover:border-[var(--primary)] transition"
          >
            <Maximize2 className="h-3 w-3 text-[var(--primary)]" />
            Ampliar
          </button>
        </div>

        <div
          ref={containerRef}
          onClick={() => setZoomOpen(true)}
          className="flex min-h-[120px] cursor-zoom-in items-center justify-center overflow-x-auto [&>svg]:max-w-full [&>svg]:h-auto"
        >
          {!svgMarkup && (
            <span className="text-xs text-[var(--text-muted)]">
              Renderizando diagrama...
            </span>
          )}
        </div>
      </div>

      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Zoom de diagrama"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--text)]">
              Vista ampliada (desliza para explorar)
            </span>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--text)] hover:border-[var(--primary)]"
              aria-label="Cerrar zoom"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div
              ref={modalRef}
              className="flex min-h-full min-w-[320px] items-center justify-center [&>svg]:w-full [&>svg]:max-w-none"
            />
          </div>
        </div>
      )}
    </>
  );
}
