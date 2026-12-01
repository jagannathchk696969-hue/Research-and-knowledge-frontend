import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookmarkCheck,
  FileText,
  FolderSearch,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';

const SUGGESTED_TOPICS = [
  'What is the impact of artificial intelligence on higher education?',
  'Analyze the future of electric vehicles and charging infrastructure in India.',
  'Compare open-weight vs proprietary frontier LLMs for enterprise deployment.',
  'Evaluate solid-state battery commercialization timelines and supply chain risks.',
];

const VERIFICATION_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#94a3b8'];

export function DashboardPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState({ recentSessions: [], recentReports: [] });
  const [quickQuestion, setQuickQuestion] = useState('');
  const [starting, setStarting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [statsRes, recentRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/recent'),
        ]);
        if (!active) return;
        setStats(statsRes.data.data);
        setRecent(recentRes.data.data);
      } catch (err) {
        if (active) addToast(getApiErrorMessage(err, 'Failed to load dashboard.'), 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [addToast]);

  const handleQuickStart = async (e) => {
    e.preventDefault();
    if (quickQuestion.trim().length < 6) {
      addToast('Please enter a research question of at least 6 characters.', 'error');
      return;
    }
    setStarting(true);
    try {
      const { data } = await api.post('/research/start', {
        question: quickQuestion.trim(),
        researchDepth: user?.researchPreferences?.defaultDepth || 'standard',
        sourceMode: user?.researchPreferences?.defaultSourceMode || 'both',
        documentIds: [],
      });
      navigate(`/research/${data.data.session.id}`);
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
      setStarting(false);
    }
  };

  const statCards = [
    {
      label: 'Total Research Sessions',
      value: stats?.totalSessions ?? 0,
      icon: FolderSearch,
      tone: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Completed Reports',
      value: stats?.completedReports ?? 0,
      icon: FileText,
      tone: 'text-violet-600 bg-violet-50',
    },
    {
      label: 'Uploaded Documents',
      value: stats?.uploadedDocuments ?? 0,
      icon: BookmarkCheck,
      tone: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Active Runs',
      value: stats?.activeSessions ?? 0,
      icon: Activity,
      tone: 'text-indigo-600 bg-indigo-50',
    },
  ];

  const nonZeroClaims = (stats?.verificationBreakdown || []).some((d) => d.value > 0);

  return (
    <div className="space-y-8">
      {/* Welcome & Quick Research Launch */}
      <section className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white p-6 sm:p-8 shadow-lg">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-300">
            Welcome back, {user?.fullName || 'Researcher'}
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight">
            What would you like to investigate today?
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Launch our 5-agent pipeline to plan sub-questions, retrieve live sources, verify claims,
            and compile a structured report.
          </p>

          <form onSubmit={handleQuickStart} className="mt-5 flex flex-col sm:flex-row gap-3">
            <label htmlFor="quick-research-input" className="visually-hidden">
              Research question
            </label>
            <input
              id="quick-research-input"
              type="text"
              value={quickQuestion}
              onChange={(e) => setQuickQuestion(e.target.value)}
              placeholder="Ask any complex research question..."
              className="flex-1 min-h-12 rounded-xl bg-white/95 px-4 py-3 text-slate-900 placeholder:text-slate-400 border border-white/20 focus:outline-none"
            />
            <button
              type="submit"
              disabled={starting}
              className="min-h-12 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 font-semibold text-sm text-white inline-flex items-center justify-center gap-2 hover:opacity-95 transition shrink-0 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {starting ? 'Starting...' : 'Start Research'}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {SUGGESTED_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setQuickQuestion(topic)}
                className="text-left text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* KPI Overview */}
      <section aria-label="Research statistics" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="mt-1.5 text-2xl font-bold text-slate-900">
                  {loading ? '—' : card.value}
                </p>
              </div>
              <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${card.tone}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Analytics Charts */}
      <section className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">7-Day Research Velocity</h2>
              <p className="text-xs text-slate-500">Sessions started vs. reports completed</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.activityTimeline || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="sessions" name="Sessions" fill="#2563eb" radius={[6, 6, 0, 0]} />
                <Bar dataKey="reports" name="Reports" fill="#7c3aed" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Claim Verification Profile</h2>
          <p className="text-xs text-slate-500 mb-3">Across all verified research claims</p>
          {nonZeroClaims ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.verificationBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {stats.verificationBreakdown.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={VERIFICATION_COLORS[idx % VERIFICATION_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-center text-sm text-slate-500 px-4">
              Complete a research session to view your claim verification breakdown.
            </div>
          )}
        </div>
      </section>

      {/* Recent Activity & Reports */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Research Activity</h2>
            <Link to="/history" className="text-xs font-semibold text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>
          {recent.recentSessions.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No research sessions yet. Start your first research above!
            </p>
          ) : (
            <ul className="space-y-3">
              {recent.recentSessions.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                >
                  <div className="min-w-0">
                    <Link
                      to={s.status === 'completed' ? `/reports/${s.id}` : `/research/${s.id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-blue-600 truncate block"
                    >
                      {s.title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {s.session_code} • {s.research_depth} •{' '}
                      {new Date(s.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold capitalize px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700">
                    {s.status.replace('_', ' ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Reports</h2>
            <Link
              to="/reports/saved"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Saved reports
            </Link>
          </div>
          {recent.recentReports.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Completed reports will appear here with clickable citations and PDF export.
            </p>
          ) : (
            <ul className="space-y-3">
              {recent.recentReports.map((r) => (
                <li key={r.id}>
                  <Link
                    to={`/reports/${r.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 hover:border-blue-200 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{r.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Updated {new Date(r.updated_at).toLocaleDateString()}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

