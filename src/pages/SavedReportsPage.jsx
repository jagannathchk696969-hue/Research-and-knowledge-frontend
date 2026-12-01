import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookmarkCheck, Loader2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useToast } from '../components/ToastProvider';

export function SavedReportsPage() {
  const { addToast } = useToast();
  const [reports, setReports] = useState([]);
  const [filterSaved, setFilterSaved] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/reports', { params: filterSaved ? { saved: 'true' } : {} })
      .then((res) => {
        if (active) setReports(res.data.data.reports || []);
      })
      .catch((err) => {
        if (active) addToast(getApiErrorMessage(err, 'Failed to load reports.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filterSaved, addToast]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Saved Reports</h1>
          <p className="text-sm text-slate-600 mt-1">
            Access your bookmarked research reports and export PDFs anytime.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setFilterSaved(true)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterSaved ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Saved Only
          </button>
          <button
            type="button"
            onClick={() => setFilterSaved(false)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              !filterSaved ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Reports
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" aria-hidden="true" />
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center px-4">
          <BookmarkCheck className="h-10 w-10 text-slate-300 mx-auto" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            {filterSaved ? 'No saved reports yet' : 'No reports generated yet'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Open any completed report and click &ldquo;Save Report&rdquo; to bookmark it here.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {reports.map((rep) => (
            <Link
              key={rep.id}
              to={`/reports/${rep.id}`}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-slate-500">
                    {rep.session?.session_code || 'REPORT'}
                  </span>
                  {rep.is_saved && (
                    <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-semibold">
                      Saved
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-base font-bold text-slate-900 line-clamp-2">{rep.title}</h2>
                {rep.session?.original_question && (
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                    {rep.session.original_question}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                <span>Updated {new Date(rep.updated_at).toLocaleDateString()}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-blue-600">
                  Open Report
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

