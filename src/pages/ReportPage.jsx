import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Bookmark,
  BookmarkCheck,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MessageSquarePlus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, getApiErrorMessage } from '../api/client';
import { CitationDialog } from '../components/CitationDialog';
import { useToast } from '../components/ToastProvider';

const STATUS_COLORS = {
  Supported: '#10b981',
  'Partially Supported': '#3b82f6',
  'Conflicting Evidence': '#f59e0b',
  Unverified: '#94a3b8',
};

/**
 * Replaces [S1], [D2] inline citation tokens inside Markdown with clickable anchor links
 * intercepted cleanly via ReactMarkdown's `a` renderer.
 */
function linkifyCitations(markdown) {
  return String(markdown || '').replace(/\[((?:S|D)\d+)\](?!\()/g, '[$1](#cite-$1)');
}

export function ReportPage() {
  const { id } = useParams();
  const { addToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSource, setSelectedSource] = useState(null);
  const [saving, setSaving] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const [followUpInput, setFollowUpInput] = useState('');
  const [allowSearch, setAllowSearch] = useState(true);
  const [askingFollowUp, setAskingFollowUp] = useState(false);

  const loadReport = useCallback(async () => {
    try {
      const res = await api.get(`/reports/${id}`);
      setData(res.data.data);
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to load report.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, addToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const sourcesByKey = useMemo(() => {
    const map = new Map();
    for (const s of data?.sources || []) {
      map.set(s.citation_key, s);
    }
    return map;
  }, [data?.sources]);

  const verificationCounts = useMemo(() => {
    const counts = {
      Supported: 0,
      'Partially Supported': 0,
      'Conflicting Evidence': 0,
      Unverified: 0,
    };
    for (const c of data?.claims || []) {
      if (counts[c.verification_status] !== undefined) {
        counts[c.verification_status] += 1;
      }
    }
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [data?.claims]);

  const handleCopyReport = async () => {
    if (!data?.report?.report_content) return;
    try {
      await navigator.clipboard.writeText(data.report.report_content);
      addToast('Report markdown copied to clipboard.', 'success');
    } catch {
      addToast('Clipboard permission denied by browser.', 'error');
    }
  };

  const handleToggleSave = async () => {
    if (!data?.report) return;
    setSaving(true);
    try {
      const res = await api.post(`/reports/${data.report.id}/save`, {
        saved: !data.report.is_saved,
      });
      setData((prev) => ({ ...prev, report: res.data.data.report }));
      addToast(
        res.data.data.report.is_saved ? 'Report saved to Saved Reports.' : 'Removed from Saved Reports.',
        'success'
      );
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!data?.report) return;
    setDownloadingPdf(true);
    try {
      const response = await api.get(`/reports/${data.report.id}/pdf`, {
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${(data.report.title || 'researchx-report')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
      addToast('PDF report downloaded.', 'success');
    } catch (err) {
      addToast(getApiErrorMessage(err, 'PDF export failed.'), 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleFollowUp = async (e) => {
    e.preventDefault();
    if (!followUpInput.trim() || !data?.session?.id) return;
    setAskingFollowUp(true);
    try {
      const res = await api.post(`/research/${data.session.id}/followup`, {
        question: followUpInput.trim(),
        allowAdditionalSearch: allowSearch,
        updateReportIfNeeded: true,
      });
      const payload = res.data.data;
      setData((prev) => ({
        ...prev,
        conversations: [
          ...(prev.conversations || []),
          payload.userMessage,
          payload.assistantMessage,
        ],
        sources: [...(prev.sources || []), ...(payload.newSources || [])],
        report: payload.report || prev.report,
      }));
      setFollowUpInput('');
      addToast(
        payload.reportUpdated
          ? 'Follow-up answered and report updated with new findings.'
          : 'Follow-up answered using session context.',
        'success'
      );
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    } finally {
      setAskingFollowUp(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-600 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" aria-hidden="true" />
        <p className="text-sm font-medium">Loading research report...</p>
      </div>
    );
  }

  if (!data?.report) {
    return (
      <div className="py-16 text-center space-y-3">
        <h1 className="text-xl font-bold text-slate-900">Report not available yet</h1>
        <Link to="/history" className="text-sm font-semibold text-blue-600 hover:underline">
          Browse Research History
        </Link>
      </div>
    );
  }

  const { report, session, sources, claims, conversations } = data;

  const markdownComponents = {
    a({ href, children }) {
      if (href && href.startsWith('#cite-')) {
        const key = href.replace('#cite-', '');
        const sourceObj = sourcesByKey.get(key);
        return (
          <button
            type="button"
            onClick={() => sourceObj && setSelectedSource(sourceObj)}
            title={sourceObj ? `Inspect [${key}]: ${sourceObj.title}` : `Citation [${key}]`}
            className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 font-mono text-xs font-semibold align-baseline transition"
          >
            [{key}]
          </button>
        );
      }
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline inline-flex items-center gap-0.5"
        >
          {children}
          <ExternalLink className="h-3 w-3 inline" aria-hidden="true" />
        </a>
      );
    },
  };

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap text-xs">
            <span className="font-mono font-semibold px-2.5 py-0.5 rounded bg-slate-100 text-slate-700">
              {session?.session_code}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {sources.length} Grounded Citations
            </span>
            <Link
              to={`/research/${session?.id}`}
              className="text-blue-600 font-semibold hover:underline"
            >
              Inspect Agent Logs
            </Link>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{report.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            Copy
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleToggleSave}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-sm font-medium transition ${
              report.is_saved
                ? 'border-violet-300 bg-violet-50 text-violet-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {report.is_saved ? (
              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            )}
            {report.is_saved ? 'Saved' : 'Save Report'}
          </button>

          <button
            type="button"
            disabled={downloadingPdf}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {downloadingPdf ? 'Exporting...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* Main Layout: Report + Follow-up Sidebar */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* Rendered 14-Section Report */}
          <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-9 shadow-xs rx-markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {linkifyCitations(report.report_content)}
            </ReactMarkdown>
          </article>

          {/* Claim Verification Matrix & Chart */}
          {claims.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Verification Audit &amp; Source Comparison
                  </h2>
                  <p className="text-xs text-slate-500">
                    Click any citation chip to inspect the supporting or contradicting source text.
                  </p>
                </div>
              </div>

              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={verificationCounts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Claims" radius={[6, 6, 0, 0]}>
                      {verificationCounts.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={STATUS_COLORS[entry.name] || '#64748b'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-labelledby="claims-table-caption"
                className="table-wrapper responsive-cards border border-slate-200 rounded-xl"
              >
                <table className="text-left text-xs sm:text-sm">
                  <caption id="claims-table-caption" className="visually-hidden">
                    Claim verification comparison table
                  </caption>
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold">
                    <tr>
                      <th className="px-4 py-3">Claim</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Citations</th>
                      <th className="px-4 py-3">Assessment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {claims.map((claim) => (
                      <tr key={claim.id} className="align-top">
                        <td data-label="Claim" className="px-4 py-3 font-medium text-slate-900">
                          {claim.claim_text}
                          <p className="text-xs font-normal text-slate-500 mt-1">
                            {claim.explanation}
                          </p>
                        </td>
                        <td data-label="Status" className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">
                            {claim.verification_status}
                          </span>
                        </td>
                        <td data-label="Citations" className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {(claim.supportingCitations || []).map((key) => (
                              <button
                                key={`s-${key}`}
                                type="button"
                                onClick={() => setSelectedSource(sourcesByKey.get(key))}
                                className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[11px] font-semibold"
                              >
                                [{key}]
                              </button>
                            ))}
                            {(claim.contradictingCitations || []).map((key) => (
                              <button
                                key={`c-${key}`}
                                type="button"
                                onClick={() => setSelectedSource(sourcesByKey.get(key))}
                                className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-mono text-[11px] font-semibold"
                              >
                                !{key}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td data-label="Assessment" className="px-4 py-3 text-xs text-slate-600">
                          {claim.confidence_assessment}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        {/* RIGHT PANEL: Follow-Up Agent & Quick Source Index */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <MessageSquarePlus className="h-5 w-5 text-violet-600" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Ask Follow-up Agent</h2>
                <p className="text-xs text-slate-500">
                  Uses this report, evidence &amp; live search if needed
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3 max-h-96 overflow-y-auto pr-1">
              {conversations.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Ask a contextual follow-up question (e.g., &ldquo;What are the biggest risks in
                  India?&rdquo;) to dig deeper.
                </p>
              ) : (
                conversations.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-3.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white ml-6'
                        : 'bg-slate-50 border border-slate-200 text-slate-800 mr-2'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="font-medium">{msg.message}</p>
                    ) : (
                      <div className="prose prose-xs max-w-none">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                          {linkifyCitations(msg.message)}
                        </ReactMarkdown>
                        {msg.report_updated && (
                          <p className="mt-2 text-[11px] font-semibold text-violet-700">
                            ✓ Findings appended to research report
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleFollowUp} className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
              <label htmlFor="followup-input" className="visually-hidden">
                Follow-up question
              </label>
              <textarea
                id="followup-input"
                rows={3}
                value={followUpInput}
                onChange={(e) => setFollowUpInput(e.target.value)}
                placeholder="Ask a follow-up question on this research..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-violet-600"
              />
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowSearch}
                  onChange={(e) => setAllowSearch(e.target.checked)}
                  className="accent-violet-600"
                />
                Retrieve additional web/PDF sources if needed
              </label>
              <button
                type="submit"
                disabled={askingFollowUp || !followUpInput.trim()}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {askingFollowUp ? 'Investigating...' : 'Ask Follow-up Question'}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900 mb-3">
              Source Citations ({sources.length})
            </h2>
            <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {sources.map((src) => (
                <li key={src.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedSource(src)}
                    className="w-full text-left rounded-lg border border-slate-200/80 hover:border-blue-300 bg-slate-50/60 px-3 py-2 text-xs transition"
                  >
                    <span className="font-mono font-bold text-blue-700 mr-1.5">
                      [{src.citation_key}]
                    </span>
                    <span className="font-medium text-slate-800">{src.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <CitationDialog
        source={selectedSource}
        open={Boolean(selectedSource)}
        onClose={() => setSelectedSource(null)}
      />
    </div>
  );
}
