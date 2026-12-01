import {
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
  AlertCircle,
  Wrench,
} from 'lucide-react';

const PIPELINE_STAGES = [
  { key: 'Planning Agent', label: 'Planning Agent', matchStatus: ['planning'] },
  { key: 'Research Agent', label: 'Research Agent', matchStatus: ['researching'] },
  { key: 'Verification Agent', label: 'Verification Agent', matchStatus: ['verifying'] },
  { key: 'Report Generation Agent', label: 'Report Generation Agent', matchStatus: ['generating_report'] },
  { key: 'Follow-up Agent', label: 'Follow-up Agent', matchStatus: [] },
];

function StatusBadge({ status }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Completed
      </span>
    );
  }
  if (status === 'processing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-200">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        Processing
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Failed
      </span>
    );
  }
  if (status === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 border border-amber-200">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Cancelled
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 border border-slate-200">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      Pending
    </span>
  );
}

export function ActivityTracker({ sessionCode, sessionStatus, logs = [] }) {
  // Derive high-level stage status from real backend logs + session status
  const stageSummaries = PIPELINE_STAGES.map((stage) => {
    const stageLogs = logs.filter((l) => l.agent_name === stage.key);
    const latest = stageLogs[stageLogs.length - 1];
    let status = 'pending';
    let summaryText = 'Waiting in queue.';

    if (latest) {
      status = latest.status;
      summaryText = latest.observation || latest.action;
    } else if (stage.matchStatus.includes(sessionStatus)) {
      status = 'processing';
      summaryText = 'Active...';
    } else if (sessionStatus === 'completed') {
      status = 'completed';
    } else if (sessionStatus === 'cancelled') {
      status = 'cancelled';
    }

    return { ...stage, status, summaryText };
  });

  return (
    <div className="space-y-4">
      {/* Stage Summary Checklist */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Live Agent Pipeline
            </p>
            <p className="text-sm font-mono font-semibold text-slate-900 mt-0.5">
              SESSION: {sessionCode || 'INITIALIZING'}
            </p>
          </div>
          <StatusBadge
            status={
              sessionStatus === 'completed'
                ? 'completed'
                : sessionStatus === 'failed'
                ? 'failed'
                : sessionStatus === 'cancelled'
                ? 'cancelled'
                : 'processing'
            }
          />
        </div>

        <ul className="mt-3 space-y-2.5">
          {stageSummaries.map((stage) => (
            <li
              key={stage.key}
              className="flex items-start justify-between gap-3 rounded-lg bg-slate-50/80 px-3 py-2.5 border border-slate-100"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">{stage.label}</p>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{stage.summaryText}</p>
              </div>
              <div className="shrink-0">
                <StatusBadge status={stage.status} />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Chronological Real-Time Tool & Agent Execution Feed */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Tool &amp; Agent Execution Logs ({logs.length})
          </h3>
        </div>

        {logs.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Waiting for orchestrator events...
          </p>
        ) : (
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {logs.map((log, idx) => (
              <div
                key={log.id || `${log.created_at}-${idx}`}
                className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{log.agent_name}</span>
                    {log.tool_name && (
                      <span className="inline-flex items-center gap-1 rounded bg-violet-50 border border-violet-200 px-1.5 py-0.5 text-[11px] font-medium text-violet-700">
                        <Wrench className="h-3 w-3" aria-hidden="true" />
                        {log.tool_name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={log.status} />
                    <span className="font-mono text-[11px] text-slate-400">
                      {log.created_at ? new Date(log.created_at).toLocaleTimeString() : ''}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-slate-700 font-medium">{log.action}</p>
                {log.observation && (
                  <p className="mt-1 text-slate-600 leading-relaxed">{log.observation}</p>
                )}
                {log.error_message && (
                  <p className="mt-1 text-red-600 font-medium">Error: {log.error_message}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

