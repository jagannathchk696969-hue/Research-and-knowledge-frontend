import { useEffect, useId, useRef } from 'react';
import { ExternalLink, FileText, Globe, X } from 'lucide-react';

export function CitationDialog({ source, open, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e) => {
      pressedOutside = outside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && outside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose?.();
      }}
      className="w-full max-w-2xl"
    >
      {source && (
        <div className="p-6 max-h-[82dvh] flex flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                {source.source_type === 'pdf' ? (
                  <FileText className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Globe className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-semibold bg-blue-100 text-blue-800">
                    [{source.citation_key}]
                  </span>
                  <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    {source.source_type === 'pdf'
                      ? `Uploaded PDF • Page ${source.page_number || 1}`
                      : 'Web Source'}
                  </span>
                </div>
                <h1 id={titleId} className="mt-1 text-base font-semibold text-slate-900">
                  {source.title}
                </h1>
              </div>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              autoFocus
              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg"
              aria-label="Close citation inspector"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 overflow-y-auto space-y-4 pr-1">
            {source.source_url && (
              <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs">
                <span className="truncate text-slate-600 font-mono">{source.source_url}</span>
                <a
                  href={source.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700 shrink-0"
                >
                  Open Source
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Extracted Evidence Passage
              </h2>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {source.extracted_content}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
              {source.relevance_score !== null && source.relevance_score !== undefined && (
                <span>Relevance Score: {source.relevance_score}</span>
              )}
              {source.published_date && <span>Published: {source.published_date}</span>}
              {source.retrieved_at && (
                <span>Retrieved: {new Date(source.retrieved_at).toLocaleString()}</span>
              )}
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-200 flex justify-end">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

