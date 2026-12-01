import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  OctagonX,
} from 'lucide-react';
import { api, getApiErrorMessage, getSseEventsUrl } from '../api/client';
import { ActivityTracker } from '../components/ActivityTracker';
import { CitationDialog } from '../components/CitationDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/ToastProvider';

const STATUS_PROGRESS = {
  queued: 8,
  planning: 22,
  researching: 52,
  verifying: 76,
  generating_report: 92,
  completed: 100,
  failed: 100,
  cancelled: 100,
};

function ClaimBadge({ status }) {
  const styles = {
    Supported: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Partially Supported': 'bg-blue-50 text-blue-700 border-blue-200',
    'Conflicting Evidence': 'bg-amber-50 text-amber-800 border-amber-200',
    Unverified: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        styles[status] || styles.Unverified
      }`}
    >
      {status}
    </span>
  );
}

export function LiveResearchPage() {
  const { sessionId } = useParams();
  const { addToast } = useToast();

  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [sources, setSources] = useState([]);
  const [claims, setClaims] = useState([]);
  const [logs, setLogs] = useState([]);
  const [report, setReport] = useState(null);
  const [planMeta, setPlanMeta] = useState(null);

  const [activeTab, setActiveTab] = useState('sources');
  const [selectedSource, setSelectedSource] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchSnapshot = useCallback(async () => {
    try {
      const { data } = await api.get(`/research/${sessionId}`);
      const d = data.data;
      setSession(d.session);
      setQuestions(d.questions || []);
      setSources(d.sources || []);
      setClaims(d.claims || []);
      setLogs(d.agentLogs || []);
      setReport(d.report || null);
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to load research session.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [sessionId, addToast]);

  useEffect(() => {
    fetchSnapshot();
  }, [fetchSnapshot]);

  // Subscribe to real backend Server-Sent Events (SSE)
  useEffect(() => {
    if (!sessionId) return undefined;
    const eventSource = new EventSource(getSseEventsUrl(sessionId));

    const onAgentLog = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        const log = parsed.data;
        setLogs((prev) => {
          if (log.id && prev.some((item) => item.id === log.id)) return prev;
          return [...prev, log];
        });
      } catch {
        // Ignore malformed frame
      }
    };

    const onSessionStatus = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        const payload = parsed.data;
        setSession((prev) =>
          prev
            ? {
                ...prev,
                status: payload.status,
                title: payload.title || payload.session?.title || prev.title,
                error_message: payload.error_message ?? prev.error_message,
              }
            : payload.session
        );
      } catch {
        // Ignore
      }
    };

    const onPlanReady = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        const payload = parsed.data;
        setPlanMeta({
          topic: payload.topic,
          objectiveSummary: payload.objectiveSummary,
          executionStrategy: payload.executionStrategy,
        });
        if (Array.isArray(payload.subQuestions)) {
          setQuestions(payload.subQuestions);
        }
        if (payload.title) {
          setSession((prev) => (prev ? { ...prev, title: payload.title } : prev));
        }
      } catch {
        // Ignore
      }
    };

    const onQuestionStatus = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        const { questionId, status } = parsed.data;
        setQuestions((prev) =>
          prev.map((q) => (q.id === questionId ? { ...q, status } : q))
        );
      } catch {
        // Ignore
      }
    };

    const onSourcesUpdated = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        const added = parsed.data?.added || [];
        setSources((prev) => {
          const existingIds = new Set(prev.map((s) => s.id));
          const uniqueNew = added.filter((s) => !existingIds.has(s.id));
          return [...prev, ...uniqueNew];
        });
      } catch {
        // Ignore
      }
    };

    const onClaimsVerified = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        const verifiedClaims = parsed.data?.claims || [];
        setClaims(verifiedClaims);
      } catch {
        // Ignore
      }
    };

    const onReportReady = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        setReport({ id: parsed.data.reportId, title: parsed.data.title });
        fetchSnapshot();
      } catch {
        // Ignore
      }
    };

    eventSource.addEventListener('agent_log', onAgentLog);
    eventSource.addEventListener('session_status', onSessionStatus);
    eventSource.addEventListener('plan_ready', onPlanReady);
    eventSource.addEventListener('question_status', onQuestionStatus);
    eventSource.addEventListener('sources_updated', onSourcesUpdated);
    eventSource.addEventListener('claims_verified', onClaimsVerified);
    eventSource.addEventListener('report_ready', onReportReady);

    return () => {
      eventSource.close();
    };
  }, [sessionId, fetchSnapshot]);

  const handleCancelResearch = async () => {
    setCancelling(true);
    try {
      await api.post(`/research/${sessionId}/cancel`);
      addToast('Research cancellation requested.', 'info');
      setCancelOpen(false);
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-600 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" aria-hidden="true" />
        <p className="text-sm font-medium">Loading live research workspace...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="py-16 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Research session not found</h1>
        <Link to="/dashboard" className="text-sm font-semibold text-blue-600 hover:underline">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const isRunning = ['queued', 'planning', 'researching', 'verifying', 'generating_report'].includes(
    session.status
  );
  const progressPct = STATUS_PROGRESS[session.status] ?? 15;
  const conflictingClaims = claims.filter((c) => c.verification_status === 'Conflicting Evidence');

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
              {session.session_code}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              {session.research_depth} depth • {session.source_mode}
            </span>
          </div>
          <h1 className="mt-1.5 text-xl font-bold text-slate-900">{session.title}</h1>
          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{session.original_question}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isRunning && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-100 transition"
            >
              <OctagonX className="h-4 w-4" aria-hidden="true" />
              Cancel Research
            </button>
          )}
          {report?.id && (
            <Link
              to={`/reports/${report.id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition"
            >
              View Final Report
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      {session.status === 'failed' && session.error_message && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900 flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Research execution stopped</p>
            <p className="mt-0.5 text-red-800">{session.error_message}</p>
          </div>
        </div>
      )}

      {/* Split-Screen Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: Plan, Sub-Questions & Live Activity Tracker */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Research Plan &amp; Sub-Questions</h2>
              <span className="text-xs font-medium text-slate-500">{questions.length} items</span>
            </div>

            {planMeta?.executionStrategy && (
              <p className="text-xs text-slate-600 bg-blue-50/70 border border-blue-100 rounded-lg p-2.5 leading-relaxed">
                {planMeta.executionStrategy}
              </p>
            )}

            {questions.length === 0 ? (
              <div className="py-5 text-center text-xs text-slate-500">
                {isRunning
                  ? 'Planning Agent is decomposing your research question...'
                  : 'No sub-questions recorded.'}
              </div>
            ) : (
              <ol className="space-y-2">
                {questions.map((q) => (
                  <li
                    key={q.id}
                    className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs"
                  >
                    <span className="h-5 w-5 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center shrink-0 text-[11px]">
                      {q.execution_order}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 leading-snug">{q.question}</p>
                      {q.rationale && (
                        <p className="text-slate-500 mt-1 leading-snug">{q.rationale}</p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 text-[11px] font-semibold capitalize px-2 py-0.5 rounded-full ${
                        q.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : q.status === 'in_progress'
                          ? 'bg-blue-50 text-blue-700'
                          : q.status === 'failed'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-slate-200/70 text-slate-600'
                      }`}
                    >
                      {q.status.replace('_', ' ')}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <ActivityTracker
            sessionCode={session.session_code}
            sessionStatus={session.status}
            logs={logs}
          />
        </div>

        {/* RIGHT PANEL: Progress, Sources, Verified Findings & Conflicts */}
        <div className="lg:col-span-7 space-y-6">
          {/* Progress Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-semibold text-slate-900 capitalize">
                Stage: {session.status.replace('_', ' ')}
              </span>
              <span className="font-mono text-xs font-semibold text-blue-600">{progressPct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  session.status === 'failed'
                    ? 'bg-red-500'
                    : session.status === 'cancelled'
                    ? 'bg-amber-500'
                    : 'bg-gradient-to-r from-blue-600 to-violet-600'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <p className="text-lg font-bold text-slate-900">{sources.length}</p>
                <p className="text-[11px] font-medium text-slate-500">Grounded Sources</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <p className="text-lg font-bold text-slate-900">{claims.length}</p>
                <p className="text-[11px] font-medium text-slate-500">Claims Audited</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <p className="text-lg font-bold text-amber-700">{conflictingClaims.length}</p>
                <p className="text-[11px] font-medium text-slate-500">Conflicts Flagged</p>
              </div>
            </div>
          </div>

          {/* Evidence & Findings Tabs */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div
              role="tablist"
              aria-label="Research evidence panels"
              className="flex border-b border-slate-200 overflow-x-auto px-2 bg-slate-50/70"
            >
              {[
                { id: 'sources', label: `Collected Sources (${sources.length})` },
                { id: 'claims', label: `Verified Claims (${claims.length})` },
                { id: 'conflicts', label: `Conflicting Evidence (${conflictingClaims.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rx-tab px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                    activeTab === tab.id ? 'text-blue-600' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5 max-h-[34rem] overflow-y-auto">
              {activeTab === 'sources' && (
                <div className="space-y-3">
                  {sources.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">
                      Collected web sources and PDF document passages will appear here in real time.
                    </p>
                  ) : (
                    sources.map((src) => (
                      <div
                        key={src.id || src.citation_key}
                        className="rounded-xl border border-slate-200 p-4 hover:border-blue-300 transition"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-mono text-xs font-semibold">
                              [{src.citation_key}]
                            </span>
                            {src.source_type === 'pdf' ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-violet-700">
                                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                PDF Page {src.page_number || 1}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                                Web Source
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedSource(src)}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-700 shrink-0"
                          >
                            Inspect Excerpt
                          </button>
                        </div>
                        <h3 className="mt-2 text-sm font-semibold text-slate-900">{src.title}</h3>
                        <p className="mt-1 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                          {src.extracted_content}
                        </p>
                        {src.source_url && (
                          <a
                            href={src.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline truncate max-w-full"
                          >
                            {src.source_url}
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'claims' && (
                <div className="space-y-3">
                  {claims.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">
                      Waiting for the Verification Agent to compare claims across sources.
                    </p>
                  ) : (
                    claims.map((claim, idx) => (
                      <div
                        key={claim.id || idx}
                        className="rounded-xl border border-slate-200 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <ClaimBadge status={claim.verification_status} />
                          <span className="text-xs font-medium text-slate-500">
                            {claim.confidence_assessment}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{claim.claim_text}</p>
                        <p className="text-xs text-slate-600 leading-relaxed">{claim.explanation}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(claim.supportingCitations || []).map((key) => (
                            <span
                              key={`sup-${key}`}
                              className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono text-[11px] font-semibold"
                            >
                              +[{key}]
                            </span>
                          ))}
                          {(claim.contradictingCitations || []).map((key) => (
                            <span
                              key={`con-${key}`}
                              className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-mono text-[11px] font-semibold"
                            >
                              -[{key}]
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'conflicts' && (
                <div className="space-y-3">
                  {conflictingClaims.length === 0 ? (
                    <div className="text-center py-8 text-sm text-slate-500 flex flex-col items-center gap-2">
                      <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                      No conflicting claims flagged for this session yet.
                    </div>
                  ) : (
                    conflictingClaims.map((claim, idx) => (
                      <div
                        key={claim.id || idx}
                        className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2"
                      >
                        <ClaimBadge status={claim.verification_status} />
                        <p className="text-sm font-semibold text-slate-900">{claim.claim_text}</p>
                        <p className="text-xs text-slate-700 leading-relaxed">{claim.explanation}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <CitationDialog
        source={selectedSource}
        open={Boolean(selectedSource)}
        onClose={() => setSelectedSource(null)}
      />

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel active research?"
        description="Stopping now will abort remaining web searches and report synthesis for this session. Collected progress so far will remain visible."
        confirmLabel="Yes, Cancel Research"
        cancelLabel="Keep Running"
        loading={cancelling}
        onConfirm={handleCancelResearch}
        onClose={() => setCancelOpen(false)}
      />
    </div>
  );
}

