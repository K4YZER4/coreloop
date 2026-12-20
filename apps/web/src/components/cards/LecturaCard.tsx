'use client';

import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Lightbulb, Volume2, Square } from 'lucide-react';
import type { ParteCurso } from '@coreloop/schema';
import { MermaidViewer } from '../MermaidViewer';

type LecturaParte = Extract<ParteCurso, { tipo: 'LECTURA' }>;

interface LecturaCardProps {
  parte: LecturaParte;
  onComplete: () => void;
}

export function LecturaCard({ parte, onComplete }: LecturaCardProps) {
  const { title, markdown, mermaidDiagram, codeSnippet, table, keyTakeaway } =
    parte.payload;
  const [ttsSupported, setTtsSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    setTtsSupported(
      typeof window !== 'undefined' && 'speechSynthesis' in window,
    );
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [parte.orden]);

  function toggleSpeech() {
    if (!ttsSupported) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = `${title}. ${markdown.replace(/[*`#_-]/g, ' ')}`;
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'es-MX';
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="inline-block rounded-full bg-[var(--slate)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text)]">
            Lectura
          </span>
          <h2 className="text-xl font-bold leading-tight text-[var(--text)]">
            {title}
          </h2>
        </div>

        {ttsSupported && (
          <button
            type="button"
            onClick={toggleSpeech}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)] transition"
          >
            {speaking ? (
              <>
                <Square className="h-3.5 w-3.5 fill-[var(--primary)] text-[var(--primary)]" />
                Parar
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-[var(--primary)]" />
                Escuchar
              </>
            )}
          </button>
        )}
      </div>

      {/* Markdown renderizado sin rehype-raw: cualquier HTML se muestra como texto seguro */}
      <div className="space-y-2 text-sm leading-relaxed text-[var(--text)] [&_strong]:font-semibold [&_strong]:text-[var(--primary)] [&_ul]:list-disc [&_ul]:pl-5 [&_code]:rounded [&_code]:bg-[var(--bg)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs">
        <ReactMarkdown>{markdown}</ReactMarkdown>
      </div>

      {mermaidDiagram && <MermaidViewer chart={mermaidDiagram} />}

      {codeSnippet && (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
          <div className="border-b border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-[11px] font-mono uppercase text-[var(--text-muted)]">
            {codeSnippet.language}
          </div>
          <pre className="overflow-x-auto p-3 text-xs font-mono leading-relaxed text-[var(--text)]">
            <code>{codeSnippet.code}</code>
          </pre>
        </div>
      )}

      {table && (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--slate)]/50 text-[var(--text)]">
                {table.headers.map((header, i) => (
                  <th key={i} className="px-3 py-2 font-semibold">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="border-b border-[var(--border)]/60 last:border-b-0"
                >
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-[var(--text-muted)]">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {keyTakeaway && (
        <div className="rounded-xl border border-[var(--primary)]/40 bg-[var(--primary)]/10 p-3.5 text-xs leading-relaxed text-[var(--text)]">
          <div className="mb-1 flex items-center gap-1.5 font-bold uppercase tracking-wide text-[11px] text-[var(--primary)]">
            <Lightbulb className="h-3.5 w-3.5 shrink-0" />
            Regla de oro
          </div>
          <p>{keyTakeaway}</p>
        </div>
      )}
    </div>
  );
}
