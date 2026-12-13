import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function DisputeCreatePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [recordId, setRecordId] = useState(params.get('recordId') || '');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('warranty');
  const [counterparty, setCounterparty] = useState('');
  const [disputedAmount, setDisputedAmount] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [expectedResolution, setExpectedResolution] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { data: recData } = useQuery({
    queryKey: ['records-for-dispute'],
    queryFn: async () => (await api.get('/records?limit=100')).data,
  });

  const records = recData?.records || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await api.post('/disputes', {
        recordId,
        title,
        category,
        counterparty,
        disputedAmount: Number(disputedAmount) || 0,
        problemDescription,
        expectedResolution,
      });
      addToast('Dispute created.', 'success');
      navigate(`/disputes/${res.data.dispute._id}`);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/disputes" className="pn-btn-secondary px-2.5 py-2">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            New Dispute
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Link a structured evidence folder to track a claim or dispute.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="pn-card p-6 space-y-4">
        {error && (
          <div className="rounded-[10px] bg-red-50 border border-red-200 p-3 text-xs text-red-700 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Related Record *
          </label>
          <select required value={recordId} onChange={(e) => setRecordId(e.target.value)} className="pn-input">
            <option value="">Select a record...</option>
            {records.map((r) => (
              <option key={r._id} value={r._id}>
                {r.title} ({r.category})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Dispute Category *
            </label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="pn-input">
              <option value="warranty">Warranty Claim</option>
              <option value="rental">Rental / Deposit</option>
              <option value="repair">Repair / Service</option>
              <option value="payment">Payment Refund</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Disputed Amount
            </label>
            <input
              type="number"
              min="0"
              value={disputedAmount}
              onChange={(e) => setDisputedAmount(e.target.value)}
              className="pn-input"
              placeholder="0"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Dispute Title *
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Security Deposit Refund Delay"
            className="pn-input"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Person or Company Involved *
          </label>
          <input
            required
            value={counterparty}
            onChange={(e) => setCounterparty(e.target.value)}
            placeholder="e.g., Sunrise PG / TechWorld Electronics"
            className="pn-input"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Problem Description *
          </label>
          <textarea
            required
            rows={3}
            value={problemDescription}
            onChange={(e) => setProblemDescription(e.target.value)}
            className="pn-input"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Expected Resolution *
          </label>
          <textarea
            required
            rows={2}
            value={expectedResolution}
            onChange={(e) => setExpectedResolution(e.target.value)}
            className="pn-input"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <Link to="/disputes" className="pn-btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="pn-btn-primary">
            {saving ? 'Creating...' : 'Create Dispute'}
          </button>
        </div>
      </form>
    </div>
  );
}
