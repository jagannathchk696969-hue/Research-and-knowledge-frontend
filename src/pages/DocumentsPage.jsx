import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  Eye,
  FileText,
  Loader2,
  Search,
  Trash2,
  UploadCloud,
  X,
  ExternalLink,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/ToastProvider';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentsPage() {
  const { addToast } = useToast();
  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const previewDialogRef = useRef(null);
  const previewTitleId = useId();

  const fetchDocuments = useCallback(
    async (query = '') => {
      try {
        const res = await api.get('/documents', { params: query ? { q: query } : {} });
        setDocuments(res.data.data.documents || []);
      } catch (err) {
        addToast(getApiErrorMessage(err, 'Failed to load documents.'), 'error');
      } finally {
        setLoading(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    const dialog = previewDialogRef.current;
    if (!dialog) return;
    if (previewDoc && !dialog.open) dialog.showModal();
    else if (!previewDoc && dialog.open) dialog.close();
  }, [previewDoc]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      addToast('Please select a valid PDF (.pdf) file.', 'error');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      addToast(`Uploaded and indexed "${data.data.document.file_name}".`, 'success');
      fetchDocuments(search);
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDocuments(search);
  };

  const openPreview = async (docId) => {
    setPreviewLoading(true);
    try {
      const { data } = await api.get(`/documents/${docId}`);
      setPreviewDoc(data.data);
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/documents/${deleteTarget.id}`);
      setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      addToast(`Deleted "${deleteTarget.file_name}".`, 'success');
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
          <h1 className="text-2xl font-bold text-slate-900">My Document Library</h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload private research PDFs (max 15 MB). Pages are extracted and indexed for agent
            citations.
          </p>
        </div>

        <label className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 cursor-pointer shrink-0">
          <UploadCloud className="h-4 w-4" aria-hidden="true" />
          {uploading ? 'Uploading & Parsing...' : 'Upload PDF'}
          <input
            type="file"
            accept="application/pdf,.pdf"
            disabled={uploading}
            onChange={handleUpload}
            className="visually-hidden"
          />
        </label>
      </div>

      {/* Search Bar */}
      <search>
        <form onSubmit={handleSearchSubmit} className="flex gap-2 max-w-md">
          <label htmlFor="doc-search" className="visually-hidden">
            Search uploaded documents
          </label>
          <div className="relative flex-1">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="doc-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents by filename..."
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

      {/* Documents Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-blue-600" aria-hidden="true" />
          </div>
        ) : documents.length === 0 ? (
          <div className="py-16 text-center px-4">
            <FileText className="h-10 w-10 text-slate-300 mx-auto" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">No documents found</h2>
            <p className="mt-1 text-sm text-slate-500">
              Upload a PDF research paper, whitepaper, or report to cite it in your research.
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="docs-table-caption"
            className="table-wrapper responsive-cards"
          >
            <table className="text-left text-sm">
              <caption id="docs-table-caption" className="visually-hidden">
                Uploaded PDF documents library
              </caption>
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Document</th>
                  <th className="px-5 py-3.5">Pages</th>
                  <th className="px-5 py-3.5">Size</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Uploaded</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70">
                    <td data-label="Document" className="px-5 py-3.5 font-medium text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 text-blue-600 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-xs">{doc.file_name}</span>
                      </div>
                    </td>
                    <td data-label="Pages" className="px-5 py-3.5 text-slate-600">
                      {doc.page_count || '—'}
                    </td>
                    <td data-label="Size" className="px-5 py-3.5 text-slate-600">
                      {formatBytes(doc.file_size_bytes)}
                    </td>
                    <td data-label="Status" className="px-5 py-3.5">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          doc.processing_status === 'ready'
                            ? 'bg-emerald-50 text-emerald-700'
                            : doc.processing_status === 'failed'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {doc.processing_status}
                      </span>
                    </td>
                    <td data-label="Uploaded" className="px-5 py-3.5 text-slate-500">
                      {new Date(doc.created_at).toLocaleDateString()}
                    </td>
                    <td data-label="Actions" className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={previewLoading}
                          onClick={() => openPreview(doc.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Document Preview Dialog */}
      <dialog
        ref={previewDialogRef}
        closedby="any"
        aria-labelledby={previewTitleId}
        onClose={() => {
          if (previewDialogRef.current) previewDialogRef.current.returnValue = '';
          setPreviewDoc(null);
        }}
        className="w-full max-w-3xl"
      >
        {previewDoc && (
          <div className="p-6 max-h-[84dvh] flex flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h1 id={previewTitleId} className="text-lg font-bold text-slate-900">
                  {previewDoc.document.file_name}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {previewDoc.document.page_count} pages •{' '}
                  {formatBytes(previewDoc.document.file_size_bytes)} • {previewDoc.chunks.length}{' '}
                  indexed passages
                </p>
              </div>
              <div className="flex items-center gap-2">
                {previewDoc.previewUrl && (
                  <a
                    href={previewDoc.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
                  >
                    Open PDF
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  autoFocus
                  onClick={() => previewDialogRef.current?.close()}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                  aria-label="Close document preview"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 overflow-y-auto space-y-3 pr-1">
              {previewDoc.chunks.map((chunk) => (
                <div
                  key={chunk.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
                >
                  <p className="font-mono font-semibold text-blue-700 mb-1.5">
                    Page {chunk.page_number} • Chunk #{chunk.chunk_index + 1}
                  </p>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {chunk.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete document?"
        description={`"${deleteTarget?.file_name}" and its extracted page passages will be permanently removed from your library.`}
        confirmLabel="Delete Document"
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

