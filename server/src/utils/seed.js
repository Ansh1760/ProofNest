import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Record } from '../models/Record.js';
import { Document } from '../models/Document.js';
import { Dispute } from '../models/Dispute.js';
import { TimelineEvent } from '../models/TimelineEvent.js';
import { syncRecordAutoReminders } from '../services/reminderService.js';
import { uploadBufferToGridFS } from '../services/gridfsService.js';

// Minimal valid 1x1 PNG buffer for synthetic demo images
const SAMPLE_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

// Minimal valid PDF buffer for synthetic demo invoices
function makeSamplePdfBuffer(title) {
  const safeText = title.replace(/[()\\]/g, '');
  const stream = `BT /F1 14 Tf 50 720 Td (${safeText}) Tj ET`;
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${stream.length} >> stream
${stream}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000335 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
405
%%EOF`;
  return Buffer.from(pdf, 'utf8');
}

export async function seedDatabase() {
  if (env.isProd) {
    throw new Error('Seed script must never run in production.');
  }

  await connectDB();

  const demoEmail = 'demo@proofnest.local';
  let user = await User.findOne({ email: demoEmail });
  if (!user) {
    const passwordHash = await bcrypt.hash('DemoPass123!', env.bcryptRounds);
    user = await User.create({
      name: 'Aarav Sharma (Demo)',
      email: demoEmail,
      passwordHash,
      isEmailVerified: true,
      storageQuotaBytes: env.defaultUserStorageQuotaBytes,
    });
  }

  const existingRecords = await Record.countDocuments({ ownerId: user._id });
  if (existingRecords > 0) {
    console.info('[Seed] Demo data already exists for demo@proofnest.local.');
    return user;
  }

  const now = new Date();
  const addDays = (d) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  // 1. HP Laptop Warranty
  const laptop = await Record.create({
    ownerId: user._id,
    category: 'electronics',
    title: 'HP Pavilion 15 Laptop',
    notes: 'Purchased for B.Tech coursework and development.',
    tags: ['laptop', 'warranty', 'electronics'],
    primaryDate: addDays(-180),
    expiryDate: addDays(185),
    amount: 64990,
    details: {
      productName: 'HP Pavilion 15',
      brand: 'HP',
      modelNumber: '15-eg2009TU',
      serialNumber: '5CD2409XYZ',
      sellerName: 'TechWorld Electronics',
      invoiceNumber: 'INV-TW-2026-881',
      purchaseDate: addDays(-180),
      purchaseAmount: 64990,
      warrantyExpiryDate: addDays(185),
    },
  });
  await syncRecordAutoReminders(laptop);

  // 2. Sunrise PG Rental Agreement
  const rental = await Record.create({
    ownerId: user._id,
    category: 'rental',
    title: 'Sunrise PG — Room 204',
    notes: '11-month student accommodation agreement with refundable security deposit.',
    tags: ['pg', 'rental', 'deposit'],
    primaryDate: addDays(-300),
    expiryDate: addDays(25),
    amount: 24000,
    details: {
      propertyName: 'Sunrise PG Accommodation',
      propertyAddress: '42 Lakeview Cross, Sector 5',
      ownerName: 'Ramesh Nair',
      ownerContact: '+91-98000-00042',
      joiningDate: addDays(-300),
      agreementExpiryDate: addDays(25),
      monthlyRent: 12000,
      securityDeposit: 24000,
      noticePeriodDays: 30,
      rentDueDay: 5,
      expectedRefundDate: addDays(14),
    },
  });
  await syncRecordAutoReminders(rental);

  // 3. Samsung Mobile Repair
  const repair = await Record.create({
    ownerId: user._id,
    category: 'repair',
    title: 'Samsung Galaxy S23 Screen Repair',
    notes: 'Authorized service center display replacement.',
    tags: ['mobile', 'repair'],
    primaryDate: addDays(-10),
    expiryDate: addDays(80),
    amount: 8500,
    details: {
      itemName: 'Samsung Galaxy S23',
      serviceProvider: 'SmartCare Authorized Service',
      serviceCenterContact: 'support@smartcare.example',
      repairDate: addDays(-10),
      repairCost: 8500,
      expectedDeliveryDate: addDays(-5),
      serviceWarrantyExpiry: addDays(80),
      serviceStatus: 'delivered',
    },
  });
  await syncRecordAutoReminders(repair);

  // Upload synthetic documents to GridFS
  let totalBytes = 0;
  const uploadSynthetic = async ({ record, filename, mimeType, buffer, documentType, pairGroupId, pairRole }) => {
    const { gridfsFileId, sha256Hash } = await uploadBufferToGridFS({
      buffer,
      filename,
      mimeType,
      ownerId: user._id,
      recordId: record._id,
    });
    totalBytes += buffer.length;
    return Document.create({
      ownerId: user._id,
      recordId: record._id,
      gridfsFileId,
      originalName: filename,
      displayName: filename,
      mimeType,
      sizeBytes: buffer.length,
      sha256Hash,
      documentType,
      pairGroupId: pairGroupId || null,
      pairRole: pairRole || null,
      userCaptureDate: new Date(),
    });
  };

  await uploadSynthetic({
    record: laptop,
    filename: 'HP-Pavilion-Invoice.pdf',
    mimeType: 'application/pdf',
    buffer: makeSamplePdfBuffer('HP Pavilion 15 Purchase Invoice - INR 64990'),
    documentType: 'purchase_invoice',
  });

  const agreementDoc = await uploadSynthetic({
    record: rental,
    filename: 'Sunrise-PG-Agreement.pdf',
    mimeType: 'application/pdf',
    buffer: makeSamplePdfBuffer('Sunrise PG Rental Agreement - Deposit INR 24000'),
    documentType: 'rental_agreement',
  });

  const depositDoc = await uploadSynthetic({
    record: rental,
    filename: 'Sunrise-PG-Deposit-Receipt.pdf',
    mimeType: 'application/pdf',
    buffer: makeSamplePdfBuffer('Security Deposit Receipt - INR 24000 Paid'),
    documentType: 'deposit_receipt',
  });

  await uploadSynthetic({
    record: rental,
    filename: 'Room-204-MoveIn.png',
    mimeType: 'image/png',
    buffer: SAMPLE_PNG_BUFFER,
    documentType: 'before_photo',
    pairGroupId: 'room-204-inspection',
    pairRole: 'before',
  });

  await uploadSynthetic({
    record: rental,
    filename: 'Room-204-MoveOut.png',
    mimeType: 'image/png',
    buffer: SAMPLE_PNG_BUFFER,
    documentType: 'after_photo',
    pairGroupId: 'room-204-inspection',
    pairRole: 'after',
  });

  await uploadSynthetic({
    record: repair,
    filename: 'Samsung-Repair-Receipt.pdf',
    mimeType: 'application/pdf',
    buffer: makeSamplePdfBuffer('SmartCare Repair Receipt - INR 8500'),
    documentType: 'repair_receipt',
  });

  user.storageUsedBytes = totalBytes;
  await user.save();

  // 4. Security Deposit Refund Dispute
  const dispute = await Dispute.create({
    ownerId: user._id,
    recordId: rental._id,
    title: 'Sunrise PG Security Deposit Refund Delay',
    category: 'rental',
    counterparty: 'Ramesh Nair (Sunrise PG)',
    disputedAmount: 24000,
    problemDescription:
      'Vacated Room 204 after serving 30-day notice period. Room was left in clean condition with no damages, but INR 24,000 security deposit has not been refunded yet.',
    expectedResolution: 'Full refund of INR 24,000 security deposit via bank transfer.',
    status: 'in_progress',
    supportingDocumentIds: [agreementDoc._id, depositDoc._id],
  });

  await TimelineEvent.insertMany([
    {
      ownerId: user._id,
      disputeId: dispute._id,
      title: 'Notice period submitted',
      description: 'Sent written 30-day move-out notice to owner.',
      eventType: 'complaint_sent',
      eventDate: addDays(-35),
    },
    {
      ownerId: user._id,
      disputeId: dispute._id,
      title: 'Room vacated & inspection photos captured',
      description: 'Handed over keys and captured move-out room photos.',
      eventType: 'document_added',
      eventDate: addDays(-5),
    },
  ]);

  console.info('[Seed] Demo user & sample records seeded successfully.');
  return user;
}

// Run directly when executed via `npm run seed`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  seedDatabase()
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}
