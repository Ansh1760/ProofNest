import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Upload,
  FileText,
  Download,
  Eye,
  ShieldCheck,
  Share2,
  Trash2,
  Edit3,
  Scale,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { api, API_BASE_URL, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { CATEGORY_META, formatBytes, formatDate, getDaysRemaining } from '../../utils/formatters';

const DOC_TYPES = [
  { value: 'purchase_invoice', label: 'Purchase Invoice' },
  { value: 'warranty_card', label: 'Warranty Card' },
  { value: 'rental_agreement', label: 'Rental Agreement' },
  { value: 'deposit_receipt', label: 'Deposit Receipt' },
  { value: 'payment_receipt', label: 'Monthly Rent / Payment Receipt' },
  { value: 'repair_receipt', label: 'Repair Receipt' },
  { value: 'before_photo', label: 'Before Photo' },
  { value: 'after_photo', label: 'After Photo' },
  { value: 'communication', label: 'Communication / Email' },
  { value: 'supporting_document', label: 'Other Supporting Doc' },
];

export function RecordDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  const [docType, setDocType] = useState('supporting_document');
  const [pairGroupId, setPairGroupId] = useState('');
  const [pairRole, setPairRole] = useState('');
  const [captureDate, setCaptureDate] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const [previewDoc, setPreviewDoc] = useState(null);
  const [shareDoc, setShareDoc] = useState(null);
  const [sharePassword, setSharePassword] = useState('');
  const [shareHours, setShareHours] = useState(72);
  const [generatedShareUrl, setGeneratedShareUrl] = useState('');
  const [verifyResults, setVerifyResults] = useState({});
  const [renamingId, setRenamingId] = useState(null);
  const [renameText, setRenameText] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['record', id],
    queryFn: async () => (await api.get(`/records/${id}`)).data,
  });

  const handleFilesUpload = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const formData = new FormData();
    formData.append('recordId', id);
    formData.append('documentType', docType);
    if (pairGroupId.trim()) formData.append('pairGroupId', pairGroupId.trim());
    if (pairRole) formData.append('pairRole', pairRole);
    if (captureDate) formData.append('userCaptureDate', captureDate);
    files.forEach((f) => formData.append('files', f));

    setUploadProgress(0);
    try {
      await api.post('/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      addToast('Document(s) uploaded to MongoDB GridFS.', 'success');
      queryClient.invalidateQueries({ queryKey: ['record', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Upload failed.'), 'error');
    } finally {
      setUploadProgress(null);
    }
  };

  const verifyMutation = useMutation({
    mutationFn: (docId) => api.post(`/documents/${docId}/verify`),
    onSuccess: (res, docId) => {
      setVerifyResults((prev) => ({ ...prev, [docId]: res.data.verification }));
      addToast(
        res.data.verification.message,
        res.data.verification.status === 'match' ? 'success' : 'error'
      );
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  const trashDocMutation = useMutation({
    mutationFn: (docId) => api.post(`/documents/${docId}/trash`),
    onSuccess: () => {
      addToast('Document moved to Trash.', 'success');
      queryClient.invalidateQueries({ queryKey: ['record', id] });
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  const renameMutation = useMutation({
    mutationFn: ({ docId, displayName }) => api.patch(`/documents/${docId}`, { displayName }),
    onSuccess: () => {
      setRenamingId(null);
      addToast('Document renamed.', 'success');
      queryClient.invalidateQueries({ queryKey: ['record', id] });
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  const handleCreateShare = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/shares', {
        resourceType: 'document',
        resourceId: shareDoc._id,
        expiresInHours: Number(shareHours) || 72,
        password: sharePassword.trim() || null,
      });
      setGeneratedShareUrl(res.data.shareUrl);
      addToast('Secure share link created.', 'success');
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    }
  };

  if (isLoading) return <div className="pn-card p-8 text-xs text-zinc-500">Loading record vault...</div>;
  if (isError || !data?.record) {
    return <div className="pn-card p-8 text-xs text-red-600 dark:text-red-400">Record not found.</div>;
  }

  const { record, documents = [], disputes = [] } = data;
  const meta = CATEGORY_META[record.category] || CATEGORY_META.other;
  const daysLeft = getDaysRemaining(record.expiryDate);

  const beforeDocs = documents.filter((d) => d.pairRole === 'before');
  const afterDocs = documents.filter((d) => d.pairRole === 'after');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Link to="/records" className="pn-btn-secondary px-2.5 py-2 mt-0.5">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                {record.title}
              </h1>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}>
                {meta.label}
              </span>
              {daysLeft !== null && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                    daysLeft < 0
                      ? 'bg-red-50 text-red-700 border-red-200/70 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900/50'
                      : daysLeft <= 30
                        ? 'bg-amber-50 text-amber-800 border-amber-200/70 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/50'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/50'
                  }`}
                >
                  {daysLeft < 0 ? `Expired ${Math.abs(daysLeft)}d ago` : `${daysLeft}d remaining`}
                </span>
              )}
            </div>
            {record.notes && <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{record.notes}</p>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to={`/records/${id}/edit`} className="pn-btn-secondary text-xs">
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Link>
          <button
            type="button"
            onClick={() => navigate(`/disputes/new?recordId=${id}`)}
            className="pn-btn-primary text-xs"
          >
            <Scale className="h-3.5 w-3.5" />
            Create Dispute
          </button>
        </div>
      </div>

      {/* Bento Details */}
      <div className="pn-card p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-3">
          Record Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          {Object.entries(record.details || {}).map(([key, val]) => {
            if (val === null || val === undefined || val === '') return null;
            const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
            const isDate = key.toLowerCase().includes('date') || key.toLowerCase().includes('expiry');
            return (
              <div
                key={key}
                className="rounded-[10px] border border-zinc-200/70 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50"
              >
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{label}</p>
                <p className="mt-0.5 text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                  {isDate ? formatDate(val) : String(val)}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Document Vault */}
      <div className="pn-card p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Digital Document Vault
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Private MongoDB GridFS storage • PDF, JPEG, PNG, WebP • SHA-256 hashed on upload
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-zinc-500 mb-1">Document Type</label>
            <select value={docType} onChange={(e) => setDocType(e.target.value)} className="pn-input py-1.5 text-xs">
              {DOC_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-zinc-500 mb-1">Before/After Role (optional)</label>
            <select value={pairRole} onChange={(e) => setPairRole(e.target.value)} className="pn-input py-1.5 text-xs">
              <option value="">None</option>
              <option value="before">Before Photo</option>
              <option value="after">After Photo</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-500 mb-1">Pair Group Name (optional)</label>
            <input
              type="text"
              value={pairGroupId}
              onChange={(e) => setPairGroupId(e.target.value)}
              placeholder="e.g., room-inspection"
              className="pn-input py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-zinc-500 mb-1">Capture Date (user-provided)</label>
            <input
              type="date"
              value={captureDate}
              onChange={(e) => setCaptureDate(e.target.value)}
              className="pn-input py-1.5 text-xs"
            />
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFilesUpload(e.dataTransfer.files);
          }}
          className={`rounded-[12px] border border-dashed p-6 text-center transition ${
            dragOver
              ? 'border-[#5E6AD2] bg-indigo-50/60 dark:bg-indigo-950/30'
              : 'border-zinc-300 bg-zinc-50/60 dark:border-zinc-700 dark:bg-zinc-900/40'
          }`}
        >
          <Upload className="mx-auto h-6 w-6 text-[#5E6AD2]" />
          <p className="mt-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Drag & drop files here, or{' '}
            <label className="text-[#5E6AD2] underline cursor-pointer">
              browse
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => handleFilesUpload(e.target.files)}
                className="hidden"
              />
            </label>
          </p>
          {uploadProgress !== null && (
            <div className="mt-3 max-w-xs mx-auto">
              <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div className="h-full bg-[#5E6AD2]" style={{ width: `${uploadProgress}%` }} />
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">Uploading... {uploadProgress}%</p>
            </div>
          )}
        </div>

        {documents.length === 0 ? (
          <p className="text-xs text-zinc-500">No documents uploaded to this record yet.</p>
        ) : (
          <div className="space-y-2.5">
            {documents.map((doc) => {
              const vResult = verifyResults[doc._id];
              return (
                <div
                  key={doc._id}
                  className="rounded-[12px] border border-zinc-200/80 bg-white p-3.5 flex flex-col gap-2.5 dark:border-zinc-800 dark:bg-zinc-900/40"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <FileText className="h-4 w-4 text-[#5E6AD2] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        {renamingId === doc._id ? (
                          <div className="flex items-center gap-2">
                            <input
                              value={renameText}
                              onChange={(e) => setRenameText(e.target.value)}
                              className="pn-input py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                renameMutation.mutate({ docId: doc._id, displayName: renameText })
                              }
                              className="pn-btn-primary py-1 px-2.5 text-xs min-h-[32px]"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <p className="font-medium text-sm text-zinc-900 dark:text-zinc-100 truncate">
                            {doc.displayName}
                          </p>
                        )}
                        <p className="text-xs text-zinc-500">
                          {doc.documentType.replace(/_/g, ' ')} • {formatBytes(doc.sizeBytes)} •{' '}
                          {formatDate(doc.createdAt)}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-400 truncate">
                          SHA-256: {doc.sha256Hash}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="pn-btn-secondary py-1 px-2.5 text-xs min-h-[32px]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                      <a
                        href={`${API_BASE_URL}/documents/${doc._id}/file?download=1`}
                        className="pn-btn-secondary py-1 px-2.5 text-xs min-h-[32px]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                      <button
                        type="button"
                        onClick={() => verifyMutation.mutate(doc._id)}
                        className="pn-btn-secondary py-1 px-2.5 text-xs min-h-[32px]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShareDoc(doc);
                          setGeneratedShareUrl('');
                        }}
                        className="pn-btn-secondary py-1 px-2.5 text-xs min-h-[32px]"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        Share
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(doc._id);
                          setRenameText(doc.displayName);
                        }}
                        className="pn-btn-secondary py-1 px-2 text-xs min-h-[32px]"
                        title="Rename"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => trashDocMutation.mutate(doc._id)}
                        className="rounded-[8px] border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40 min-h-[32px]"
                        title="Move to trash"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {vResult && (
                    <div
                      className={`rounded-[10px] px-3 py-2 text-xs flex items-start gap-2 border ${
                        vResult.status === 'match'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50'
                          : 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/50'
                      }`}
                    >
                      {vResult.status === 'match' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-medium">{vResult.message}</p>
                        <p className="text-[11px] opacity-80 mt-0.5">{vResult.disclaimer}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Before & After Comparison */}
      {(beforeDocs.length > 0 || afterDocs.length > 0) && (
        <div className="pn-card p-5 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Before & After Proof Comparison
          </h2>
          <p className="text-xs text-zinc-500">
            Capture dates shown are user-provided and not independently verified.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Before</p>
              {beforeDocs.map((d) => (
                <div key={d._id} className="rounded-[10px] border border-zinc-200 p-2.5 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
                  <img
                    src={`${API_BASE_URL}/documents/${d._id}/file`}
                    alt={d.displayName}
                    className="w-full h-48 object-contain rounded-[8px] bg-white dark:bg-zinc-950"
                  />
                  <p className="mt-2 text-xs font-medium">{d.displayName}</p>
                  <p className="text-[11px] text-zinc-500">
                    Capture: {formatDate(d.userCaptureDate)} • Uploaded: {formatDate(d.createdAt)}
                  </p>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">After</p>
              {afterDocs.map((d) => (
                <div key={d._id} className="rounded-[10px] border border-zinc-200 p-2.5 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
                  <img
                    src={`${API_BASE_URL}/documents/${d._id}/file`}
                    alt={d.displayName}
                    className="w-full h-48 object-contain rounded-[8px] bg-white dark:bg-zinc-950"
                  />
                  <p className="mt-2 text-xs font-medium">{d.displayName}</p>
                  <p className="text-[11px] text-zinc-500">
                    Capture: {formatDate(d.userCaptureDate)} • Uploaded: {formatDate(d.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Linked Disputes */}
      {disputes.length > 0 && (
        <div className="pn-card p-5">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">Linked Disputes</h2>
          <div className="space-y-2">
            {disputes.map((disp) => (
              <Link
                key={disp._id}
                to={`/disputes/${disp._id}`}
                className="flex items-center justify-between rounded-[10px] border border-zinc-200 p-3 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900/50 text-xs"
              >
                <span className="font-medium">{disp.title}</span>
                <span className="capitalize text-zinc-500">{disp.status.replace('_', ' ')}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-4xl rounded-[12px] border border-zinc-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh] dark:border-zinc-800 dark:bg-[#111114]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-medium text-sm truncate">{previewDoc.displayName}</h3>
              <button type="button" onClick={() => setPreviewDoc(null)} className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-zinc-100 dark:bg-zinc-950 p-4 flex items-center justify-center">
              {previewDoc.mimeType === 'application/pdf' ? (
                <iframe
                  title={previewDoc.displayName}
                  src={`${API_BASE_URL}/documents/${previewDoc._id}/file`}
                  className="w-full h-[70vh] rounded-[8px] bg-white"
                />
              ) : (
                <img
                  src={`${API_BASE_URL}/documents/${previewDoc._id}/file`}
                  alt={previewDoc.displayName}
                  className="max-h-[70vh] object-contain rounded-[8px]"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {shareDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-[12px] border border-zinc-200 bg-white p-6 shadow-xl space-y-4 dark:border-zinc-800 dark:bg-[#111114]">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Share "{shareDoc.displayName}"</h3>
              <button type="button" onClick={() => setShareDoc(null)}>
                <X className="h-4 w-4 text-zinc-400" />
              </button>
            </div>

            {generatedShareUrl ? (
              <div className="space-y-3">
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  Secure read-only share link created:
                </p>
                <input readOnly value={generatedShareUrl} className="pn-input text-xs" />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(generatedShareUrl);
                    addToast('Link copied to clipboard.', 'success');
                  }}
                  className="pn-btn-primary w-full"
                >
                  Copy Share Link
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateShare} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Expires in (hours)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="720"
                    value={shareHours}
                    onChange={(e) => setShareHours(e.target.value)}
                    className="pn-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Optional Password
                  </label>
                  <input
                    type="password"
                    value={sharePassword}
                    onChange={(e) => setSharePassword(e.target.value)}
                    placeholder="Leave blank for no password"
                    className="pn-input"
                  />
                </div>
                <button type="submit" className="pn-btn-primary w-full">
                  Generate Secure Link
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
