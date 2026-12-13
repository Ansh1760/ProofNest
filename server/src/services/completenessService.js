const CHECKLISTS = {
  warranty: [
    { key: 'purchase_invoice', label: 'Purchase invoice / bill', matchTypes: ['purchase_invoice', 'invoice', 'receipt'] },
    { key: 'warranty_card', label: 'Warranty card or policy', matchTypes: ['warranty_card'] },
    { key: 'product_photo', label: 'Product condition photo', matchTypes: ['product_photo', 'before_photo', 'after_photo'] },
    { key: 'communication', label: 'Written claim or seller communication', matchTypes: ['communication', 'complaint_letter', 'email_screenshot'] },
  ],
  rental: [
    { key: 'rental_agreement', label: 'Signed rental agreement', matchTypes: ['rental_agreement', 'agreement'] },
    { key: 'deposit_receipt', label: 'Security deposit payment receipt', matchTypes: ['deposit_receipt', 'payment_receipt', 'receipt'] },
    { key: 'before_photos', label: 'Original room condition photos (before)', matchTypes: ['before_photo', 'room_photo'], pairRole: 'before' },
    { key: 'after_photos', label: 'Final room condition photos (after)', matchTypes: ['after_photo', 'room_photo'], pairRole: 'after' },
    { key: 'refund_request', label: 'Written refund request', matchTypes: ['communication', 'complaint_letter', 'refund_request'] },
  ],
  repair: [
    { key: 'repair_receipt', label: 'Repair bill or service job sheet', matchTypes: ['repair_receipt', 'receipt', 'invoice'] },
    { key: 'before_photos', label: 'Before-repair condition photo', matchTypes: ['before_photo', 'product_photo'], pairRole: 'before' },
    { key: 'after_photos', label: 'After-repair condition photo', matchTypes: ['after_photo', 'product_photo'], pairRole: 'after' },
    { key: 'communication', label: 'Service center communication', matchTypes: ['communication', 'complaint_letter'] },
  ],
  payment: [
    { key: 'payment_receipt', label: 'Payment receipt or transaction proof', matchTypes: ['payment_receipt', 'receipt', 'invoice'] },
    { key: 'communication', label: 'Merchant/recipient communication', matchTypes: ['communication', 'complaint_letter'] },
  ],
  other: [
    { key: 'supporting_document', label: 'Primary supporting document', matchTypes: ['supporting_document', 'invoice', 'receipt', 'agreement'] },
    { key: 'communication', label: 'Related communication record', matchTypes: ['communication', 'complaint_letter'] },
  ],
};

/**
 * Compute transparent, rule-based Evidence Completeness Score for a dispute.
 * Measures document organization and completeness — NOT legal validity or probability of winning.
 */
export function calculateEvidenceCompleteness(category, documents = [], timelineEvents = []) {
  const checklist = CHECKLISTS[category] || CHECKLISTS.other;
  const availableItems = [];
  const missingItems = [];

  for (const item of checklist) {
    const matched = documents.some((doc) => {
      const typeMatch = item.matchTypes.includes(doc.documentType);
      const roleMatch = item.pairRole ? doc.pairRole === item.pairRole : false;
      const nameHint = doc.displayName?.toLowerCase().includes(item.key.replace('_', ' '));
      return typeMatch || roleMatch || nameHint;
    });

    if (matched) {
      availableItems.push({ key: item.key, label: item.label, status: 'available' });
    } else {
      missingItems.push({ key: item.key, label: item.label, status: 'missing' });
    }
  }

  // Also check if timeline has at least 1 documented event
  const hasTimeline = timelineEvents.length > 0;
  const totalCount = checklist.length + 1;
  const completedCount = availableItems.length + (hasTimeline ? 1 : 0);
  const percentage = Math.round((completedCount / totalCount) * 100);

  const suggestions = missingItems.map(
    (m) => `Upload or tag a document as "${m.label}" to strengthen your organized evidence folder.`
  );
  if (!hasTimeline) {
    suggestions.push('Add at least one chronological event to the dispute timeline.');
  }

  return {
    percentage,
    completedCount,
    totalCount,
    availableItems,
    missingItems,
    hasTimeline,
    suggestions,
    disclaimer:
      'This score reflects how completely your supporting documents and timeline are organized in ProofNest. It does not measure legal validity or predict the outcome of a dispute.',
  };
}
