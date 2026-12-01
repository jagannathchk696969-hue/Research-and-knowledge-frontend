import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Globe, Layers, Sparkles, UploadCloud, CheckCircle2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';

const SUGGESTIONS = [
  'What is the impact of artificial intelligence on education?',
  'Research the future of electric vehicles and battery recycling.',
  'Compare global carbon pricing policies and industrial competitiveness.',
  'How are multi-agent AI architectures changing enterprise software workflows?',
];

const DEPTH_OPTIONS = [
  {
    value: 'quick',
    label: 'Quick Research',
    desc: '4–5 sub-questions • Fast overview',
  },
  {
    value: 'standard',
    label: 'Standard Research',
    desc: '5–6 sub-questions • Balanced depth & verification',
  },
  {
    value: 'deep',
    label: 'Deep Research',
    desc: '6–8 sub-questions • Exhaustive cross-source audit',
  },
];

const SOURCE_OPTIONS = [
  { value: 'both', label: 'Web Search + Uploaded PDFs', icon: Layers },
  { value: 'web', label: 'Web Search Only', icon: Globe },
  { value: 'documents', label: 'Uploaded Documents Only', icon: FileText },
];

export function NewResearchPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [question, setQuestion] = useState('');
  const [researchDepth, setResearchDepth] = useState(
    user?.researchPreferences?.defaultDepth || 'standard'
  );
  const [sourceMode, setSourceMode] = useState(
    user?.researchPreferences?.defaultSourceMode || 'both'
  );
  const [documents, setDocuments] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadDocuments = async () => {
    try {
      const { data } = await api.get('/documents');
      const readyDocs = (data.data.documents || []).filter((d) => d.processing_status === 'ready');
      setDocuments(readyDocs);
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      addToast('Only PDF (.pdf) documents are supported.', 'error');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploaded = data.data.document;
      setDocuments((prev) => [uploaded, ...prev]);
      setSelectedDocIds((prev) => [...prev, uploaded.id]);
      addToast(`Uploaded & indexed "${uploaded.file_name}" (${uploaded.page_count} pages).`, 'success');
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const toggleDoc = (id) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (question.trim().length < 6) {
      addToast('Please enter a research question of at least 6 characters.', 'error');
      return;
    }
    if (sourceMode === 'documents' && documents.length === 0) {
      addToast('Upload at least one PDF document before running Document-Only research.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/research/start', {
        question: question.trim(),
        researchDepth,
        sourceMode,
        documentIds: selectedDocIds,
      });
      navigate(`/research/${data.data.session.id}`);
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">New Autonomous Research</h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure your research question, depth, and evidence sources. Five specialized agents
          will execute and stream live updates.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-7"
      >
        {/* Main Research Question */}
        <div className="rx-field flex flex-col">
          <label htmlFor="research-question" className="text-sm font-semibold text-slate-900 mb-2">
            Research Question <span aria-hidden="true" className="text-red-600">*</span>
          </label>
          <textarea
            id="research-question"
            name="question"
            rows={4}
            required
            minLength={6}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., What is the impact of artificial intelligence on education, including adoption benefits, academic integrity risks, and policy readiness?"
            className="w-full rounded-xl border border-slate-300 p-4 text-slate-900 bg-white focus:border-blue-600 resize-y"
          />
          <div className="rx-error-msg">
            <span role="img" aria-label="Error">⚠️</span> Enter a research question (minimum 6 characters).
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setQuestion(s)}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 text-slate-700 transition text-left"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Research Depth (visible radio options) */}
        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-slate-900">Research Depth</legend>
          <div className="grid sm:grid-cols-3 gap-3">
            {DEPTH_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`cursor-pointer rounded-xl border p-4 transition flex items-start gap-3 ${
                  researchDepth === opt.value
                    ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="researchDepth"
                  value={opt.value}
                  checked={researchDepth === opt.value}
                  onChange={() => setResearchDepth(opt.value)}
                  className="mt-1 accent-blue-600"
                />
                <div>
                  <span className="text-sm font-semibold text-slate-900 block">{opt.label}</span>
                  <span className="text-xs text-slate-600 mt-0.5 block">{opt.desc}</span>
                </div>
              </label>
            ))}
          </div>
        </fieldset>

        {/* Source Selection */}
        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-slate-900">Evidence Sources</legend>
          <div className="grid sm:grid-cols-3 gap-3">
            {SOURCE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              return (
                <label
                  key={opt.value}
                  className={`cursor-pointer rounded-xl border p-4 transition flex items-center gap-3 ${
                    sourceMode === opt.value
                      ? 'border-violet-600 bg-violet-50/70 ring-1 ring-violet-600'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="sourceMode"
                    value={opt.value}
                    checked={sourceMode === opt.value}
                    onChange={() => setSourceMode(opt.value)}
                    className="accent-violet-600"
                  />
                  <Icon className="h-4 w-4 text-slate-700 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-medium text-slate-900">{opt.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* PDF Upload & Library Selection */}
        {sourceMode !== 'web' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Reference PDF Documents (Optional)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Upload a new PDF or select from your indexed library. Passages are cited with page
                  numbers.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer shrink-0">
                <UploadCloud className="h-4 w-4 text-blue-600" aria-hidden="true" />
                {uploading ? 'Indexing PDF...' : 'Upload PDF'}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={uploading}
                  onChange={handleFileUpload}
                  className="visually-hidden"
                />
              </label>
            </div>

            {documents.length === 0 ? (
              <p className="text-xs text-slate-500">
                No PDF documents indexed yet. Upload a PDF above or continue with Web Search.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2.5 max-h-48 overflow-y-auto">
                {documents.map((doc) => {
                  const checked = selectedDocIds.includes(doc.id);
                  return (
                    <label
                      key={doc.id}
                      className={`cursor-pointer flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                        checked
                          ? 'bg-blue-50 border-blue-300 text-blue-950'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDoc(doc.id)}
                        className="accent-blue-600"
                      />
                      <span className="truncate font-medium flex-1">{doc.file_name}</span>
                      <span className="text-slate-400 shrink-0">{doc.page_count}p</span>
                      {checked && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0" aria-hidden="true" />
                      )}
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="min-h-12 px-7 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white font-semibold text-sm inline-flex items-center gap-2 shadow-md shadow-blue-600/20 hover:opacity-95 transition disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Launching Agents...' : 'Start Research'}
          </button>
        </div>
      </form>
    </div>
  );
}

