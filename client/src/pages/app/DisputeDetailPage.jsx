import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Download,
  Sparkles,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Copy,
} from 'lucide-react';
import { api, API_BASE_URL, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';

export function DisputeDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evType, setEvType] = useState('follow_up');
  const [evDate, setEvDate] = useState(new Date().toISOString().slice(0, 10));

  const [templateType, setTemplateType] = useState('general_complaint');
  const [tone, setTone] = useState('professional');
  const [consentChecked, setConsentChecked] = useState(false);
  const [editableDraft, setEditableDraft] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['dispute', id],
    queryFn: async () => (await api.get(`/disputes/${id}`)).data,
  });

  const statusMutation = useMutation({
    mutationFn: (status) => api.patch(`/disputes/${id}`, { status }),
    onSuccess: () => {
      addToast('Dispute status updated.', 'success');
      queryClient.invalidateQueries({ queryKey: ['dispute', id] });
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  const addEventMutation = useMutation({
    mutationFn: (payload) => api.post(`/disputes/${id}/timeline`, payload),
    onSuccess: () => {
      setEvTitle('');
      setEvDesc('');
      addToast('Timeline event added.', 'success');
      queryClient.invalidateQueries({ queryKey: ['dispute', id] });
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  const deleteEventMutation = useMutation({
    mutationFn: (eventId) => api.delete(`/disputes/${id}/timeline/${eventId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dispute', id] });
    },
  });

  const aiMutation = useMutation({
    mutationFn: () =>
      api.post(`/disputes/${id}/ai-complaint`, {
        templateType,
        tone,
        consentConfirmed: consentChecked,
      }),
    onSuccess: (res) => {
      const draft = res.data.draft;
      setEditableDraft(`Subject: ${draft.subject}\n\n${draft.body}`);
      addToast(
        draft.source === 'gemini'
          ? 'AI complaint draft generated via Gemini.'
          : 'Complaint draft generated using ProofNest template fallback.',
        'success'
      );
      queryClient.invalidateQueries({ queryKey: ['dispute', id] });
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  if (isLoading) return <div className="pn-card p-8 text-xs text-zinc-500">Loading dispute...</div>;
  if (isError || !data?.dispute) {
    return <div className="pn-card p-8 text-xs text-red-600 dark:text-red-400">Dispute not found.</div>;
  }

  const { dispute, documents = [], timelineEvents = [], completeness } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Link to="/disputes" className="pn-btn-secondary px-2.5 py-2">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {dispute.title}
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Against: {dispute.counterparty} • Amount: {dispute.disputedAmount ?? 0}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dispute.status}
            onChange={(e) => statusMutation.mutate(e.target.value)}
            className="pn-input w-auto py-1.5 text-xs"
            aria-label="Dispute status"
          >
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="awaiting_response">Awaiting Response</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <a
            href={`${API_BASE_URL}/disputes/${id}/report-pdf`}
            className="pn-btn-primary text-xs"
            target="_blank"
            rel="noreferrer"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF Report
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Bento Column */}
        <div className="space-y-5">
          <div className="pn-card p-5 space-y-3 text-xs">
            <h2 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">Case Summary</h2>
            <div>
              <p className="text-zinc-400">Problem Description</p>
              <p className="text-zinc-800 dark:text-zinc-200 mt-0.5 leading-relaxed">
                {dispute.problemDescription}
              </p>
            </div>
            <div>
              <p className="text-zinc-400">Expected Resolution</p>
              <p className="text-zinc-800 dark:text-zinc-200 mt-0.5 leading-relaxed">
                {dispute.expectedResolution}
              </p>
            </div>
            <Link
              to={`/records/${dispute.recordId?._id || dispute.recordId}`}
              className="inline-block font-medium text-[#5E6AD2] hover:underline pt-1"
            >
              Open Related Record Vault ({documents.length} docs) →
            </Link>
          </div>

          {completeness && (
            <div className="pn-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
                  Evidence Completeness
                </h2>
                <span className="text-base font-semibold text-[#5E6AD2]">{completeness.percentage}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#5E6AD2]"
                  style={{ width: `${completeness.percentage}%` }}
                />
              </div>
              <ul className="space-y-2 text-xs pt-1">
                {completeness.availableItems.map((item) => (
                  <li key={item.key} className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </li>
                ))}
                {completeness.missingItems.map((item) => (
                  <li key={item.key} className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                    <Circle className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-zinc-400 border-t border-zinc-100 dark:border-zinc-800 pt-2.5 leading-relaxed">
                {completeness.disclaimer}
              </p>
            </div>
          )}
        </div>

        {/* Right Bento Column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="pn-card p-5 space-y-4">
            <h2 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
              Chronological Evidence Timeline
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addEventMutation.mutate({
                  title: evTitle,
                  description: evDesc,
                  eventType: evType,
                  eventDate: evDate,
                });
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-zinc-50/80 p-3 rounded-[10px] border border-zinc-200/80 dark:bg-zinc-900/50 dark:border-zinc-800"
            >
              <input
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Event title..."
                className="pn-input sm:col-span-2 py-1.5 text-xs"
              />
              <select
                value={evType}
                onChange={(e) => setEvType(e.target.value)}
                className="pn-input py-1.5 text-xs"
              >
                <option value="incident">Incident</option>
                <option value="payment">Payment</option>
                <option value="complaint_sent">Complaint Sent</option>
                <option value="response_received">Response Received</option>
                <option value="follow_up">Follow-up</option>
                <option value="resolution">Resolution</option>
              </select>
              <input
                type="date"
                required
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className="pn-input py-1.5 text-xs"
              />
              <input
                value={evDesc}
                onChange={(e) => setEvDesc(e.target.value)}
                placeholder="Notes or communication details (optional)..."
                className="pn-input sm:col-span-3 py-1.5 text-xs"
              />
              <button type="submit" disabled={addEventMutation.isPending} className="pn-btn-primary py-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>

            <div className="space-y-3">
              {timelineEvents.map((evt) => (
                <div
                  key={evt._id}
                  className="flex items-start justify-between gap-3 border-l-2 border-[#5E6AD2] pl-3.5 py-0.5"
                >
                  <div>
                    <p className="text-[11px] text-zinc-400">
                      {formatDate(evt.eventDate)} • {evt.eventType.replace(/_/g, ' ')}
                    </p>
                    <p className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{evt.title}</p>
                    {evt.description && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">{evt.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteEventMutation.mutate(evt._id)}
                    className="text-zinc-400 hover:text-red-600 p-1"
                    title="Delete event"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pn-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#5E6AD2]" />
              <h2 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                AI Complaint Draft Generator
              </h2>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Generates a draft using only your dispute summary, counterparty, and expected
              resolution (template fallback is used if Gemini API is unset). Drafts are never sent automatically.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Complaint Type
                </label>
                <select
                  value={templateType}
                  onChange={(e) => setTemplateType(e.target.value)}
                  className="pn-input py-1.5 text-xs"
                >
                  <option value="warranty_claim">Warranty Claim Email</option>
                  <option value="deposit_refund">Security Deposit Refund Request</option>
                  <option value="repair_complaint">Repair Service Complaint</option>
                  <option value="payment_refund">Payment Refund Request</option>
                  <option value="follow_up">Follow-Up Email</option>
                  <option value="general_complaint">General Complaint Letter</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">Tone</label>
                <select value={tone} onChange={(e) => setTone(e.target.value)} className="pn-input py-1.5 text-xs">
                  <option value="professional">Professional</option>
                  <option value="polite">Polite</option>
                  <option value="firm">Firm</option>
                </select>
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 rounded border-zinc-300 text-[#5E6AD2]"
              />
              <span>
                I consent to generating a draft using the case summary and counterparty name above.
              </span>
            </label>

            <button
              type="button"
              disabled={!consentChecked || aiMutation.isPending}
              onClick={() => aiMutation.mutate()}
              className="pn-btn-primary text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiMutation.isPending ? 'Generating Draft...' : 'Generate Complaint Draft'}
            </button>

            {editableDraft && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Editable Draft</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(editableDraft);
                      addToast('Draft copied to clipboard.', 'success');
                    }}
                    className="pn-btn-secondary py-1 px-2.5 text-xs min-h-[30px]"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </button>
                </div>
                <textarea
                  rows={10}
                  value={editableDraft}
                  onChange={(e) => setEditableDraft(e.target.value)}
                  className="pn-input font-mono text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
