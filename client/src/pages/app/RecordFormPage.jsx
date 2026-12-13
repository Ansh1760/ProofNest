import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Laptop, Home, Wrench, FileArchive, ScanText, ArrowLeft, Check } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { scanBillImageLocally } from '../../utils/ocrParser';

const CATEGORIES = [
  { key: 'electronics', label: 'Electronics & Warranty', desc: 'Laptops, phones, invoices & warranties', icon: Laptop },
  { key: 'rental', label: 'PG & Rental', desc: 'Agreements, deposits, rent receipts & room photos', icon: Home },
  { key: 'repair', label: 'Repair & Services', desc: 'Service bills, delivery dates & warranties', icon: Wrench },
  { key: 'other', label: 'Other Documents', desc: 'Certificates, subscriptions & miscellaneous proofs', icon: FileArchive },
];

export function RecordFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [category, setCategory] = useState('electronics');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [details, setDetails] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [ocrProgress, setOcrProgress] = useState(null);
  const [ocrResult, setOcrResult] = useState(null);

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/records/${id}`)
      .then((res) => {
        const r = res.data.record;
        setCategory(r.category);
        setTitle(r.title);
        setNotes(r.notes || '');
        setTagsInput((r.tags || []).join(', '));
        const formatted = { ...(r.details || {}) };
        for (const k of Object.keys(formatted)) {
          if (k.toLowerCase().includes('date') || k.toLowerCase().includes('expiry')) {
            if (formatted[k]) formatted[k] = String(formatted[k]).slice(0, 10);
          }
        }
        setDetails(formatted);
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const setField = (key, val) => {
    setDetails((prev) => ({ ...prev, [key]: val }));
  };

  const handleOcrFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast('Local OCR scanner supports JPEG, PNG, and WebP bill images.', 'error');
      return;
    }
    setOcrProgress(0);
    setOcrResult(null);
    try {
      const result = await scanBillImageLocally(file, setOcrProgress);
      setOcrResult(result);
      addToast(`OCR scan complete (${result.confidence}% confidence). Please verify fields below.`, 'info');
    } catch {
      addToast('OCR scan could not extract text. Please enter details manually.', 'error');
    } finally {
      setOcrProgress(null);
    }
  };

  const applyOcrToForm = () => {
    if (!ocrResult) return;
    if (category === 'electronics') {
      if (ocrResult.sellerName) setField('sellerName', ocrResult.sellerName);
      if (ocrResult.invoiceNumber) setField('invoiceNumber', ocrResult.invoiceNumber);
      if (ocrResult.purchaseDate) setField('purchaseDate', ocrResult.purchaseDate);
      if (ocrResult.purchaseAmount) setField('purchaseAmount', ocrResult.purchaseAmount);
    } else if (category === 'repair') {
      if (ocrResult.sellerName) setField('serviceProvider', ocrResult.sellerName);
      if (ocrResult.purchaseDate) setField('repairDate', ocrResult.purchaseDate);
      if (ocrResult.purchaseAmount) setField('repairCost', ocrResult.purchaseAmount);
    }
    if (ocrResult.warrantyNote) {
      setNotes((prev) =>
        prev ? `${prev}\nOCR Warranty Note: ${ocrResult.warrantyNote}` : `OCR Warranty Note: ${ocrResult.warrantyNote}`
      );
    }
    addToast('Reviewed OCR fields applied to form.', 'success');
    setOcrResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      if (isEdit) {
        await api.patch(`/records/${id}`, { title, notes, tags, details });
        addToast('Record updated successfully.', 'success');
        navigate(`/records/${id}`);
      } else {
        const res = await api.post('/records', { category, title, notes, tags, details });
        addToast('Record created! You can now upload supporting documents.', 'success');
        navigate(`/records/${res.data.record._id}`);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save record.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="pn-card p-8 text-xs text-zinc-500">Loading record...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/records" className="pn-btn-secondary px-2.5 py-2">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {isEdit ? 'Edit Record' : 'New Record'}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Select a category and enter structured details for automatic reminders.
          </p>
        </div>
      </div>

      {!isEdit && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CATEGORIES.map(({ key, label, desc, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setCategory(key);
                setDetails({});
              }}
              className={`text-left rounded-[12px] border p-4 transition-all ${
                category === key
                  ? 'border-[#5E6AD2] bg-indigo-50/50 ring-2 ring-[#5E6AD2]/15 dark:bg-indigo-950/30 dark:border-[#6366F1]'
                  : 'border-zinc-200/80 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#111114] dark:hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`h-4 w-4 ${category === key ? 'text-[#5E6AD2]' : 'text-zinc-500'}`} />
                <span className="font-medium text-sm text-zinc-900 dark:text-zinc-100">{label}</span>
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{desc}</p>
            </button>
          ))}
        </div>
      )}

      {!isEdit && (category === 'electronics' || category === 'repair') && (
        <div className="pn-card p-4 bg-indigo-50/30 border-indigo-200/60 dark:bg-indigo-950/15 dark:border-indigo-900/40 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ScanText className="h-4 w-4 text-[#5E6AD2] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Local OCR Bill Scanner (Optional)
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Runs locally in your browser using Tesseract.js — nothing leaves your device.
                </p>
              </div>
            </div>
            <label className="pn-btn-secondary cursor-pointer shrink-0 text-xs">
              <span>Scan Bill Image</span>
              <input type="file" accept="image/*" onChange={handleOcrFile} className="hidden" />
            </label>
          </div>

          {ocrProgress !== null && (
            <div className="text-xs text-[#5E6AD2] font-medium">Scanning locally... {ocrProgress}%</div>
          )}

          {ocrResult && (
            <div className="rounded-[10px] border border-indigo-200/70 bg-white p-3.5 space-y-3 dark:border-indigo-900/50 dark:bg-zinc-900">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                Review & edit extracted values before applying (Confidence: {ocrResult.confidence}%):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-zinc-500 mb-1">Seller / Provider</label>
                  <input
                    className="pn-input py-1.5 text-xs"
                    value={ocrResult.sellerName}
                    onChange={(e) => setOcrResult({ ...ocrResult, sellerName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Invoice Number</label>
                  <input
                    className="pn-input py-1.5 text-xs"
                    value={ocrResult.invoiceNumber}
                    onChange={(e) => setOcrResult({ ...ocrResult, invoiceNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Date (YYYY-MM-DD)</label>
                  <input
                    className="pn-input py-1.5 text-xs"
                    value={ocrResult.purchaseDate}
                    onChange={(e) => setOcrResult({ ...ocrResult, purchaseDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Amount</label>
                  <input
                    className="pn-input py-1.5 text-xs"
                    value={ocrResult.purchaseAmount}
                    onChange={(e) => setOcrResult({ ...ocrResult, purchaseAmount: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOcrResult(null)} className="pn-btn-secondary py-1 text-xs min-h-[32px]">
                  Discard
                </button>
                <button type="button" onClick={applyOcrToForm} className="pn-btn-primary py-1 text-xs min-h-[32px]">
                  <Check className="h-3.5 w-3.5" />
                  Apply Fields
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="pn-card p-5 sm:p-6 space-y-4">
        {error && (
          <div className="rounded-[10px] bg-red-50 border border-red-200 p-3 text-xs text-red-700 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Record Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              category === 'electronics'
                ? 'e.g., HP Pavilion 15 Laptop'
                : category === 'rental'
                  ? 'e.g., Sunrise PG — Room 204'
                  : category === 'repair'
                    ? 'e.g., Samsung S23 Screen Repair'
                    : 'e.g., University Fee Receipt'
            }
            className="pn-input"
          />
        </div>

        {category === 'electronics' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Product Name *</label>
              <input required className="pn-input" value={details.productName || ''} onChange={(e) => setField('productName', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Brand</label>
              <input className="pn-input" value={details.brand || ''} onChange={(e) => setField('brand', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Model Number</label>
              <input className="pn-input" value={details.modelNumber || ''} onChange={(e) => setField('modelNumber', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Serial Number</label>
              <input className="pn-input" value={details.serialNumber || ''} onChange={(e) => setField('serialNumber', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Seller Name</label>
              <input className="pn-input" value={details.sellerName || ''} onChange={(e) => setField('sellerName', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Invoice Number</label>
              <input className="pn-input" value={details.invoiceNumber || ''} onChange={(e) => setField('invoiceNumber', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Purchase Date</label>
              <input type="date" className="pn-input" value={details.purchaseDate || ''} onChange={(e) => setField('purchaseDate', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Purchase Amount</label>
              <input type="number" min="0" className="pn-input" value={details.purchaseAmount ?? ''} onChange={(e) => setField('purchaseAmount', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Warranty Expiry Date (auto-creates reminder)
              </label>
              <input type="date" className="pn-input" value={details.warrantyExpiryDate || ''} onChange={(e) => setField('warrantyExpiryDate', e.target.value)} />
            </div>
          </div>
        )}

        {category === 'rental' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Property or PG Name *</label>
              <input required className="pn-input" value={details.propertyName || ''} onChange={(e) => setField('propertyName', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Property Address</label>
              <input className="pn-input" value={details.propertyAddress || ''} onChange={(e) => setField('propertyAddress', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Owner Name</label>
              <input className="pn-input" value={details.ownerName || ''} onChange={(e) => setField('ownerName', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Owner Contact</label>
              <input className="pn-input" value={details.ownerContact || ''} onChange={(e) => setField('ownerContact', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Joining Date</label>
              <input type="date" className="pn-input" value={details.joiningDate || ''} onChange={(e) => setField('joiningDate', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Agreement Expiry Date</label>
              <input type="date" className="pn-input" value={details.agreementExpiryDate || ''} onChange={(e) => setField('agreementExpiryDate', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Monthly Rent</label>
              <input type="number" min="0" className="pn-input" value={details.monthlyRent ?? ''} onChange={(e) => setField('monthlyRent', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Security Deposit</label>
              <input type="number" min="0" className="pn-input" value={details.securityDeposit ?? ''} onChange={(e) => setField('securityDeposit', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Rent Due Day (1-31)</label>
              <input type="number" min="1" max="31" className="pn-input" value={details.rentDueDay ?? ''} onChange={(e) => setField('rentDueDay', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Expected Deposit Refund Date</label>
              <input type="date" className="pn-input" value={details.expectedRefundDate || ''} onChange={(e) => setField('expectedRefundDate', e.target.value)} />
            </div>
          </div>
        )}

        {category === 'repair' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Product or Service Name *</label>
              <input required className="pn-input" value={details.itemName || ''} onChange={(e) => setField('itemName', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Service Provider</label>
              <input className="pn-input" value={details.serviceProvider || ''} onChange={(e) => setField('serviceProvider', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Service Center Contact</label>
              <input className="pn-input" value={details.serviceCenterContact || ''} onChange={(e) => setField('serviceCenterContact', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Service Status</label>
              <select className="pn-input" value={details.serviceStatus || 'submitted'} onChange={(e) => setField('serviceStatus', e.target.value)}>
                <option value="submitted">Submitted</option>
                <option value="in_progress">In Progress</option>
                <option value="ready">Ready for Pickup</option>
                <option value="delivered">Delivered</option>
                <option value="issue_reported">Issue Reported</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Repair Date</label>
              <input type="date" className="pn-input" value={details.repairDate || ''} onChange={(e) => setField('repairDate', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Repair Cost</label>
              <input type="number" min="0" className="pn-input" value={details.repairCost ?? ''} onChange={(e) => setField('repairCost', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Expected Delivery Date</label>
              <input type="date" className="pn-input" value={details.expectedDeliveryDate || ''} onChange={(e) => setField('expectedDeliveryDate', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Service Warranty Expiry</label>
              <input type="date" className="pn-input" value={details.serviceWarrantyExpiry || ''} onChange={(e) => setField('serviceWarrantyExpiry', e.target.value)} />
            </div>
          </div>
        )}

        {category === 'other' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Document Type</label>
              <input className="pn-input" placeholder="e.g., Receipt, Certificate" value={details.documentType || ''} onChange={(e) => setField('documentType', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Relevant Date</label>
              <input type="date" className="pn-input" value={details.relevantDate || ''} onChange={(e) => setField('relevantDate', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Optional Expiry Date</label>
              <input type="date" className="pn-input" value={details.expiryDate || ''} onChange={(e) => setField('expiryDate', e.target.value)} />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Tags (comma-separated)
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="e.g., laptop, warranty, 2026"
            className="pn-input"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Notes</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="pn-input"
            placeholder="Additional details or context..."
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <Link to="/records" className="pn-btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="pn-btn-primary">
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Record'}
          </button>
        </div>
      </form>
    </div>
  );
}
