import { createWorker } from 'tesseract.js';

/**
 * Parse raw OCR text from a bill or receipt into structured candidate fields.
 * Never treated as verified until the user explicitly reviews and confirms.
 */
export function parseReceiptText(text = '') {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Seller name heuristic: first non-empty line with letters
  const sellerName = lines.find((l) => /[a-zA-Z]{3,}/.test(l)) || '';

  // Invoice number heuristic
  const invMatch = text.match(/(?:invoice|inv|bill|receipt)\s*(?:no\.?|#|number)?\s*[:\-]?\s*([A-Z0-9\-\/]{4,})/i);
  const invoiceNumber = invMatch ? invMatch[1] : '';

  // Date heuristic (YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY)
  let purchaseDate = '';
  const isoDate = text.match(/\b(20\d{2}[-\/](?:0?[1-9]|1[0-2])[-\/](?:0?[1-9]|[12]\d|3[01]))\b/);
  const dmyDate = text.match(/\b((?:0?[1-9]|[12]\d|3[01])[-\/](?:0?[1-9]|1[0-2])[-\/](20\d{2}))\b/);
  if (isoDate) {
    purchaseDate = isoDate[1].replace(/\//g, '-');
  } else if (dmyDate) {
    const parts = dmyDate[1].split(/[-\/]/);
    purchaseDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }

  // Amount heuristic: look for Total / Amount / INR / Rs / $
  const amtMatch = text.match(
    /(?:total|grand\s*total|amount|net\s*payable|rs\.?|inr|\$)\s*[:\-]?\s*([0-9,]+\.\d{2}|[0-9,]{2,})/i
  );
  const purchaseAmount = amtMatch ? amtMatch[1].replace(/,/g, '') : '';

  // Warranty heuristic
  const warMatch = text.match(/(\d+)\s*(?:year|yr|month|mo)s?\s*warranty/i);
  const warrantyNote = warMatch ? warMatch[0] : '';

  return {
    sellerName,
    invoiceNumber,
    purchaseDate,
    purchaseAmount,
    warrantyNote,
    rawText: text,
  };
}

/**
 * Run Tesseract.js OCR locally in the browser on an image File.
 */
export async function scanBillImageLocally(file, onProgress) {
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(Math.round((m.progress || 0) * 100));
      }
    },
  });
  try {
    const { data } = await worker.recognize(file);
    return {
      confidence: Math.round(data.confidence || 0),
      ...parseReceiptText(data.text || ''),
    };
  } finally {
    await worker.terminate();
  }
}
