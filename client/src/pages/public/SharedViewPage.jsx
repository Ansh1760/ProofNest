import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Lock, Download, FileText, ShieldCheck, AlertCircle } from 'lucide-react';
import { Logo } from '../../components/Logo';
import { ThemeToggle } from '../../components/ThemeToggle';
import { api, API_BASE_URL, getApiErrorMessage } from '../../services/api';
import { formatBytes, formatDate } from '../../utils/formatters';

export function SharedViewPage() {
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [verifiedPassword, setVerifiedPassword] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/shared/${token}`)
      .then((res) => {
        if (res.data.requiresPassword) {
          setRequiresPassword(true);
        } else {
          setData(res.data);
        }
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load shared link.')))
      .finally(() => setLoading(false));
  }, [token]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post(`/shared/${token}/verify`, { password });
      setVerifiedPassword(password);
      setRequiresPassword(false);
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid password.'));
    }
  };

  const buildDownloadUrl = (docId) => {
    const params = new URLSearchParams();
    if (docId) params.set('documentId', docId);
    if (verifiedPassword) params.set('password', verifiedPassword);
    const qs = params.toString();
    return `${API_BASE_URL}/shared/${token}/file${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] py-10 px-4">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/">
            <Logo size="md" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50 px-3 py-1 text-xs font-medium text-[#5E6AD2] dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Read-Only Share
            </span>
            <ThemeToggle />
          </div>
        </div>

        <div className="pn-card p-6 sm:p-8">
          {loading ? (
            <p className="text-sm text-zinc-500">Loading shared resource...</p>
          ) : error && !requiresPassword ? (
            <div className="text-center py-6 space-y-3">
              <AlertCircle className="mx-auto h-9 w-9 text-red-500" />
              <h1 className="text-base font-semibold">Link Unavailable</h1>
              <p className="text-sm text-zinc-500">{error}</p>
            </div>
          ) : requiresPassword ? (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100">
                <Lock className="h-4 w-4 text-[#5E6AD2]" />
                <h1 className="text-base font-semibold">Password Protected Share</h1>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Enter the password provided by the document owner to view this shared item.
              </p>
              {error && (
                <p className="rounded-[10px] bg-red-50 border border-red-200 p-2.5 text-xs text-red-700 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-300">
                  {error}
                </p>
              )}
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter share password"
                className="pn-input"
              />
              <button type="submit" className="pn-btn-primary w-full">
                Unlock Shared View
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4">
                <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{data.share?.title}</h1>
                <p className="mt-1 text-xs text-zinc-500">
                  Expires: {formatDate(data.share?.expiresAt)}
                  {data.share?.maxDownloads
                    ? ` • Downloads: ${data.share.downloadCount}/${data.share.maxDownloads}`
                    : ''}
                </p>
              </div>

              {data.document && (
                <div className="rounded-[12px] border border-zinc-200 bg-zinc-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 dark:border-zinc-800 dark:bg-zinc-900/60">
                  <div className="flex items-start gap-3">
                    <FileText className="h-5 w-5 text-[#5E6AD2] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-sm">{data.document.displayName}</p>
                      <p className="text-xs text-zinc-500">
                        {formatBytes(data.document.sizeBytes)} • SHA-256:{' '}
                        {data.document.sha256Hash?.slice(0, 16)}...
                      </p>
                    </div>
                  </div>
                  <a
                    href={buildDownloadUrl()}
                    className="pn-btn-primary shrink-0"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </a>
                </div>
              )}

              {data.record && (
                <div className="space-y-3">
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">{data.record.notes || 'Shared record.'}</p>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Attached Documents</h2>
                  <div className="space-y-2">
                    {(data.documents || []).map((doc) => (
                      <div
                        key={doc._id}
                        className="flex items-center justify-between rounded-[10px] border border-zinc-200 p-3 text-sm dark:border-zinc-800"
                      >
                        <span className="truncate font-medium">{doc.displayName}</span>
                        <a
                          href={buildDownloadUrl(doc._id)}
                          className="text-[#5E6AD2] text-xs font-medium hover:underline ml-3 shrink-0"
                          target="_blank"
                          rel="noreferrer"
                        >
                          Download
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.dispute && (
                <div className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                  <p><strong>Counterparty:</strong> {data.dispute.counterparty}</p>
                  <p><strong>Status:</strong> {data.dispute.status}</p>
                  <p><strong>Summary:</strong> {data.dispute.problemDescription}</p>
                  <p><strong>Expected Resolution:</strong> {data.dispute.expectedResolution}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
