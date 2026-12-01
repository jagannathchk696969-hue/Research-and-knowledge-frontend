import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  FileSearch,
  Globe,
  Layers,
  MessageSquarePlus,
  Scale,
  ShieldCheck,
  Sparkles,
  FileText,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const AGENTS = [
  {
    step: '01',
    name: 'Planning Agent',
    role: 'Decomposition & Strategy',
    description:
      'Breaks complex questions into 4–8 non-overlapping sub-questions, determines source requirements, and builds a transparent execution plan.',
    icon: Layers,
    color: 'text-blue-600 bg-blue-50 border-blue-200',
  },
  {
    step: '02',
    name: 'Research Agent',
    role: 'Live Web & PDF Retrieval',
    description:
      'Queries real-time web search APIs and extracts page-cited passages from your uploaded PDF documents while removing duplicate sources.',
    icon: FileSearch,
    color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
  },
  {
    step: '03',
    name: 'Verification Agent',
    role: 'Cross-Source Fact Auditing',
    description:
      'Compares claims across independent sources, isolates contradictions, flags weak evidence, and maps supporting vs. opposing citations.',
    icon: Scale,
    color: 'text-violet-600 bg-violet-50 border-violet-200',
  },
  {
    step: '04',
    name: 'Report Generation Agent',
    role: '14-Section Synthesis',
    description:
      'Compiles executive summaries, detailed analysis, conflicting viewpoints, limitations, open questions, and downloadable PDF reports.',
    icon: FileText,
    color: 'text-blue-700 bg-blue-50 border-blue-200',
  },
  {
    step: '05',
    name: 'Follow-up Agent',
    role: 'Contextual Deep-Dives',
    description:
      'Retains full session context and collected evidence to answer follow-up questions, run targeted extra searches, and update reports.',
    icon: MessageSquarePlus,
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  },
];

const TECH_STACK = [
  { category: 'Frontend', items: 'React, Vite, Tailwind CSS, Recharts, React Markdown' },
  { category: 'Backend', items: 'Node.js, Express REST API, SSE Streaming, Zod, Multer' },
  { category: 'AI & Reasoning', items: 'Google Gemini API (Structured JSON & Multi-Agent)' },
  { category: 'Research Tools', items: 'Tavily Web Search API, PDF Page Extraction' },
  { category: 'Data & Security', items: 'Supabase PostgreSQL, RLS, Storage, JWT + bcrypt' },
  { category: 'Notifications', items: 'Brevo Transactional Email API' },
];

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="ResearchX AI Home">
            <Logo />
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-slate-900 transition">
              How It Works
            </a>
            <a href="#agents" className="hover:text-slate-900 transition">
              5 AI Agents
            </a>
            <a href="#features" className="hover:text-slate-900 transition">
              Features
            </a>
            <a href="#tech-stack" className="hover:text-slate-900 transition">
              Tech Stack
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition"
              >
                Open Workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth?mode=login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition"
                >
                  Start Research
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28 bg-gradient-to-b from-slate-50 via-white to-white">
          <div
            className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl"
            aria-hidden="true"
          >
            <div className="relative left-1/2 aspect-[1155/678] w-[60rem] -translate-x-1/2 bg-gradient-to-tr from-blue-200 to-violet-200 opacity-35" />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-4 py-1.5 text-xs font-semibold text-blue-700 mb-6">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Research Smarter. Discover Faster. Make Better Decisions.
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 max-w-4xl mx-auto leading-[1.1]">
              Your Research.{' '}
              <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                Reimagined with AI.
              </span>
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
              An intelligent research workspace that searches, verifies and transforms information
              into reliable, structured knowledge.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to={user ? '/research/new' : '/auth?mode=register'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white font-semibold shadow-lg shadow-blue-600/20 hover:opacity-95 transition"
              >
                Start Research
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#agents"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold hover:bg-slate-50 transition"
              >
                Explore Multi-Agent Pipeline
              </a>
            </div>

            {/* Live Pipeline Preview Card */}
            <div className="mt-14 max-w-4xl mx-auto rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 overflow-hidden text-left">
              <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between text-xs font-mono">
                <span>RESEARCH SESSION: RX-1024 • AUTONOMOUS MULTI-AGENT PIPELINE</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  SSE LIVE STREAM
                </span>
              </div>
              <div className="p-6 grid sm:grid-cols-2 gap-4 bg-slate-50/50">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-lg bg-white border border-slate-200 px-3.5 py-2.5 text-sm">
                    <span className="font-medium text-slate-800">Planning Agent</span>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      5 Sub-questions
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white border border-slate-200 px-3.5 py-2.5 text-sm">
                    <span className="font-medium text-slate-800">Web Search &amp; PDF Reader</span>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      14 Grounded Sources
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white border border-blue-200 px-3.5 py-2.5 text-sm">
                    <span className="font-medium text-slate-900">Verification Agent</span>
                    <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                      Cross-checking Claims
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                      Evidence-First Guarantee
                    </p>
                    <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                      Every factual statement is linked to an actual retrieved web URL or uploaded
                      PDF page number, with explicit flags for conflicting or unverified claims.
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Zero fabricated citations
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                      RLS Isolated
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-20 bg-white border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                From Open Question to Verified Intelligence
              </h2>
              <p className="mt-3 text-slate-600">
                Unlike generic chat assistants, ResearchX AI orchestrates specialized tools and
                verification stages before writing a single word of your report.
              </p>
            </div>

            <div className="mt-12 grid md:grid-cols-4 gap-6">
              {[
                {
                  num: '1',
                  title: 'Ask & Attach PDFs',
                  desc: 'Enter your research question, choose Quick/Standard/Deep depth, and attach reference PDFs.',
                },
                {
                  num: '2',
                  title: 'Decompose & Retrieve',
                  desc: 'Planning & Research Agents break down sub-questions and gather deduplicated web + PDF evidence.',
                },
                {
                  num: '3',
                  title: 'Verify & Detect Conflicts',
                  desc: 'The Verification Agent compares claims across sources and separates supported facts from disputes.',
                },
                {
                  num: '4',
                  title: 'Export & Follow Up',
                  desc: 'Inspect clickable citations, download PDF reports, and ask contextual follow-up questions.',
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 hover:shadow-md transition"
                >
                  <div className="h-9 w-9 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center text-sm">
                    {step.num}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Five AI Agents */}
        <section id="agents" className="py-20 bg-slate-50 border-t border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Multi-Agent Architecture
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Five Specialized Autonomous Agents
              </h2>
              <p className="mt-3 text-slate-600">
                Coordinated by a central orchestrator with live SSE observability, bounded retries,
                and instant user cancellation.
              </p>
            </div>

            <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {AGENTS.map((agent) => {
                const Icon = agent.icon;
                return (
                  <div
                    key={agent.name}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-md transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className={`p-2.5 rounded-xl border ${agent.color}`}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-400">
                        AGENT {agent.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-slate-900">{agent.name}</h3>
                    <p className="text-xs font-semibold text-violet-600 mt-0.5">{agent.role}</p>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {agent.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Platform Features */}
        <section id="features" className="py-20 bg-white border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 text-center">
              Built for Serious Research Workflows
            </h2>
            <div className="mt-12 grid md:grid-cols-3 gap-6">
              {[
                {
                  icon: Bot,
                  title: 'Live Agent Activity Tracker',
                  desc: 'Watch every sub-question, Tavily web search, PDF page extraction, and verification pass stream live over SSE.',
                },
                {
                  icon: Globe,
                  title: 'Dual Grounded Sources',
                  desc: 'Combine real-time web research with private uploaded PDF documents cited down to exact page numbers.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Zero-Fabrication Discipline',
                  desc: 'Click any citation badge [S1] or [D2] to inspect the raw source excerpt, URL, or PDF passage directly.',
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="rounded-2xl border border-slate-200 p-6">
                    <Icon className="h-6 w-6 text-blue-600" aria-hidden="true" />
                    <h3 className="mt-4 text-lg font-semibold text-slate-900">{feat.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Tech Stack */}
        <section id="tech-stack" className="py-16 bg-slate-900 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold tracking-tight">Production Technology Stack</h2>
            <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {TECH_STACK.map((item) => (
                <div
                  key={item.category}
                  className="rounded-xl border border-slate-800 bg-slate-800/60 p-4"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                    {item.category}
                  </p>
                  <p className="mt-1.5 text-sm text-slate-200">{item.items}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-950 text-slate-400 py-8 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <p className="font-semibold text-white">ResearchX AI</p>
          <p>Research Smarter. Discover Faster. Make Better Decisions.</p>
        </div>
      </footer>
    </div>
  );
}

