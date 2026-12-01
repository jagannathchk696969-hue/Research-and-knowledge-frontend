import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileText, Loader2, PlusCircle, Search, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/ToastProvider';

export function HistoryPage() {
  const { addToast } = useToast();
  const [sessions, setSessions] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSessions = useCallback(
    async (query = '') => {
      try {
        const res = await api.get('/research', { params: query ? { q: query } : {} });
        setSessions(res.data.data.sessions || []);
      } catch (err) {
        addToast(getApiErrorMessage(err, 'Failed to load research history.'), 'error');
      } finally {
        setLoading(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchSessions(search);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/research/${deleteTarget.id}`);
      setSessions((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      addToast('Research session deleted.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Research History</h1>
          <p className="text-sm text-slate-600 mt-1">
            Reopen completed reports, inspect live agent logs, or ask follow-up questions.
          </p>
        </div>

        <Link
          to="/research/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 shrink-0"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          New Research
        </Link>
      </div>

      <search>
        <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
          <label htmlFor="history-search" className="visually-hidden">
            Search research history
          </label>
          <div className="relative flex-1">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="history-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics or questions..."
              className="w-full min-h-11 pl-10 pr-4 rounded-xl border border-slate-300 bg-white text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Search
          </button>
        </form>
      </search>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" aria-hidden="true" />
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center px-4">
          <p className="text-base font-semibold text-slate-900">No research sessions found</p>
          <p className="text-sm text-slate-500 mt-1">
            Start a new research task to build your knowledge archive.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {s.session_code}
                  </span>
                  <span className="capitalize font-semibold text-blue-600">
                    {s.research_depth} • {s.source_mode}
                  </span>
                  <span className="capitalize px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                    {s.status.replace('_', ' ')}
                  </span>
                  <span className="text-slate-400">
                    {new Date(s.created_at).toLocaleString()}
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900 truncate">{s.title}</h2>
                <p className="text-xs text-slate-600 line-clamp-1">{s.original_question}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  to={`/research/${s.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Workspace
                </Link>
                {s.report?.id && (
                  <Link
                    to={`/reports/${s.report.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Open Report
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(s)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete research session?"
        description={`"${deleteTarget?.title}" and all its sources, claims, report, and follow-up history will be permanently deleted.`}
        confirmLabel="Delete Session"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

