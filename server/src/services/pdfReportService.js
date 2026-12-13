import PDFDocument from 'pdfkit';

/**
 * Stream a professional Evidence Report PDF into an Express response or writable stream.
 */
export function buildEvidenceReportPDF({
  dispute,
  record,
  documents,
  timelineEvents,
  completeness,
  user,
  options = {},
}) {
  const { includeHashes = true, includeUserDetails = true } = options;

  const doc = new PDFDocument({
    size: 'A4',
    margin: 50,
    bufferPages: true,
    info: {
      Title: `ProofNest Evidence Report - ${dispute.title}`,
      Author: 'ProofNest Personal Evidence Platform',
    },
  });

  // Header Banner
  doc.rect(0, 0, doc.page.width, 72).fill('#172554');
  doc
    .fillColor('#FFFFFF')
    .fontSize(20)
    .font('Helvetica-Bold')
    .text('ProofNest', 50, 22);
  doc
    .fontSize(10)
    .font('Helvetica')
    .fillColor('#CBD5E1')
    .text('Every proof, in one safe place — Organized Evidence Report', 50, 46);

  doc.y = 95;
  doc.fillColor('#0F172A');

  // Case Summary
  doc.fontSize(16).font('Helvetica-Bold').text(dispute.title);
  doc.moveDown(0.4);
  doc
    .fontSize(10)
    .font('Helvetica')
    .fillColor('#475569')
    .text(`Generated: ${new Date().toLocaleString()} | Status: ${dispute.status.toUpperCase()}`);

  if (includeUserDetails && user) {
    doc.text(`Prepared by: ${user.name} (${user.email})`);
  }

  doc.moveDown(1);
  doc.fillColor('#0F172A').fontSize(12).font('Helvetica-Bold').text('1. Case Overview');
  doc.moveDown(0.3);
  doc.fontSize(10).font('Helvetica');
  doc.text(`Related Record: ${record?.title || 'N/A'} (${record?.category || 'N/A'})`);
  doc.text(`Counterparty: ${dispute.counterparty}`);
  doc.text(`Disputed Amount: ${dispute.disputedAmount ?? 0}`);
  doc.moveDown(0.4);
  doc.font('Helvetica-Bold').text('Problem Description (User-Provided):');
  doc.font('Helvetica').text(dispute.problemDescription);
  doc.moveDown(0.4);
  doc.font('Helvetica-Bold').text('Expected Resolution (User-Provided):');
  doc.font('Helvetica').text(dispute.expectedResolution);

  // Evidence Completeness
  if (completeness) {
    doc.moveDown(1);
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .text(`2. Evidence Organization Score: ${completeness.percentage}%`);
    doc.moveDown(0.3);
    doc.fontSize(9).font('Helvetica').fillColor('#475569').text(completeness.disclaimer);
    doc.fillColor('#0F172A').fontSize(10);
    doc.moveDown(0.3);
    for (const item of completeness.availableItems) {
      doc.text(`[Available] ${item.label}`);
    }
    for (const item of completeness.missingItems) {
      doc.fillColor('#94A3B8').text(`[Missing]   ${item.label}`);
    }
    doc.fillColor('#0F172A');
  }

  // Chronological Timeline
  doc.moveDown(1);
  doc.fontSize(12).font('Helvetica-Bold').text('3. Chronological Evidence Timeline');
  doc.moveDown(0.3);
  doc.fontSize(10).font('Helvetica');
  if (!timelineEvents || timelineEvents.length === 0) {
    doc.fillColor('#64748B').text('No timeline events recorded.');
    doc.fillColor('#0F172A');
  } else {
    for (const evt of timelineEvents) {
      const dateStr = new Date(evt.eventDate).toLocaleDateString();
      doc.font('Helvetica-Bold').text(`${dateStr} — ${evt.title} (${evt.eventType})`);
      if (evt.description) {
        doc.font('Helvetica').text(`   ${evt.description}`);
      }
      doc.moveDown(0.3);
    }
  }

  // Supporting Document Index
  doc.moveDown(0.8);
  doc.fontSize(12).font('Helvetica-Bold').text('4. Supporting Document Index');
  doc.moveDown(0.3);
  doc.fontSize(10).font('Helvetica');
  if (!documents || documents.length === 0) {
    doc.fillColor('#64748B').text('No supporting documents attached.');
    doc.fillColor('#0F172A');
  } else {
    documents.forEach((d, idx) => {
      const sizeKb = Math.max(1, Math.round((d.sizeBytes || 0) / 1024));
      doc
        .font('Helvetica-Bold')
        .text(`${idx + 1}. ${d.displayName} (${d.documentType}, ${sizeKb} KB)`);
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#475569')
        .text(`   Uploaded: ${new Date(d.createdAt).toLocaleString()}`);
      if (includeHashes && d.sha256Hash) {
        doc.text(`   SHA-256: ${d.sha256Hash}`);
      }
      doc.fillColor('#0F172A').fontSize(10);
      doc.moveDown(0.3);
    });
  }

  // Legal Disclaimer
  doc.moveDown(1);
  doc
    .fontSize(8.5)
    .fillColor('#64748B')
    .text(
      'Disclaimer: This report organizes user-provided records, documents, and timelines stored in ProofNest. File hashes confirm byte-level consistency with uploaded files, and this report does not independently certify legal authenticity or constitute legal advice.'
    );

  // Page numbers
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc
      .fontSize(8)
      .fillColor('#64748B')
      .text(
        `Page ${i + 1} of ${range.count} — ProofNest Evidence Report`,
        50,
        doc.page.height - 35,
        { align: 'center', width: doc.page.width - 100 }
      );
  }

  doc.end();
  return doc;
}
