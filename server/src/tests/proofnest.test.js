import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { createApp } from '../app.js';
import { Reminder } from '../models/Reminder.js';
import { Notification } from '../models/Notification.js';
import { Document } from '../models/Document.js';
import { processDueReminders } from '../jobs/reminderJob.js';

let app;
let userAAgent;
let userBAgent;

const SAMPLE_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >> endobj\ntrailer << /Size 4 /Root 1 0 R >>\n%%EOF',
  'utf8'
);

const SAMPLE_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await connectDB();
  app = createApp();
  userAAgent = request.agent(app);
  userBAgent = request.agent(app);
});

afterAll(async () => {
  await disconnectDB();
});

describe('ProofNest Backend API & Security Suite', () => {
  let recordAId;
  let docAId;
  let disputeAId;
  let shareToken;
  let shareLinkId;

  it('GET /api/health returns healthy status with GridFS storage', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('connected');
    expect(res.body.storage).toBe('mongodb-gridfs');
  });

  it('registers User A with HTTP-only cookies and rejects weak passwords', async () => {
    const weak = await request(app).post('/api/auth/register').send({
      name: 'User A',
      email: 'usera@example.com',
      password: '123',
    });
    expect(weak.status).toBe(400);

    const res = await request(app).post('/api/auth/register').send({
      name: 'User A',
      email: 'usera@example.com',
      password: 'Password123',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('usera@example.com');
    const cookies = res.headers['set-cookie'] || [];
    expect(cookies.some((c) => c.startsWith('pn_access=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.startsWith('pn_refresh=') && c.includes('HttpOnly'))).toBe(true);
  });

  it('logs in User A and User B via agent cookies and supports password reset', async () => {
    const loginA = await userAAgent
      .post('/api/auth/login')
      .send({ email: 'usera@example.com', password: 'Password123' });
    expect(loginA.status).toBe(200);

    const regB = await userBAgent.post('/api/auth/register').send({
      name: 'User B',
      email: 'userb@example.com',
      password: 'Password123',
    });
    expect(regB.status).toBe(201);

    // Forgot & reset password for User B
    const forgot = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'userb@example.com' });
    expect(forgot.status).toBe(200);
    expect(forgot.body.devResetToken).toBeTruthy();

    const reset = await request(app).post('/api/auth/reset-password').send({
      token: forgot.body.devResetToken,
      password: 'NewPassword123',
    });
    expect(reset.status).toBe(200);

    // Re-login User B with new password
    const loginB = await userBAgent
      .post('/api/auth/login')
      .send({ email: 'userb@example.com', password: 'NewPassword123' });
    expect(loginB.status).toBe(200);
  });

  it('enforces category-specific record validation and CRUD', async () => {
    const invalid = await userAAgent.post('/api/records').send({
      category: 'electronics',
      title: 'Missing Product Name',
      details: {},
    });
    expect(invalid.status).toBe(400);

    const futureDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString();
    const created = await userAAgent.post('/api/records').send({
      category: 'electronics',
      title: 'HP Pavilion Laptop',
      details: {
        productName: 'HP Pavilion 15',
        brand: 'HP',
        purchaseAmount: 65000,
        warrantyExpiryDate: futureDate,
      },
    });
    expect(created.status).toBe(201);
    recordAId = created.body.record._id;

    // Auto-reminder should be created
    const reminders = await Reminder.find({ recordId: recordAId });
    expect(reminders.length).toBe(1);
    expect(reminders[0].reminderType).toBe('warranty_expiry');
  });

  it('validates file magic bytes and stores valid PDF in GridFS with SHA-256', async () => {
    // Reject spoofed PDF
    const spoofed = await userAAgent
      .post('/api/documents')
      .field('recordId', recordAId)
      .attach('files', Buffer.from('<script>alert(1)</script>'), 'evil.pdf');
    expect(spoofed.status).toBe(400);
    expect(spoofed.body.code).toBe('INVALID_FILE_CONTENT');

    // Accept real PDF
    const valid = await userAAgent
      .post('/api/documents')
      .field('recordId', recordAId)
      .field('documentType', 'purchase_invoice')
      .attach('files', SAMPLE_PDF, 'invoice.pdf');
    expect(valid.status).toBe(201);
    expect(valid.body.documents.length).toBe(1);
    docAId = valid.body.documents[0]._id;
    expect(valid.body.documents[0].sha256Hash).toHaveLength(64);
  });

  it('prevents User B from accessing, downloading, verifying, or deleting User A resources (IDOR)', async () => {
    const getRec = await userBAgent.get(`/api/records/${recordAId}`);
    expect(getRec.status).toBe(404);

    const delRec = await userBAgent.delete(`/api/records/${recordAId}`);
    expect(delRec.status).toBe(404);

    const dlDoc = await userBAgent.get(`/api/documents/${docAId}/file`);
    expect(dlDoc.status).toBe(404);

    const verifyDoc = await userBAgent.post(`/api/documents/${docAId}/verify`);
    expect(verifyDoc.status).toBe(404);

    // Unauthenticated access blocked
    const unauth = await request(app).get(`/api/documents/${docAId}/file`);
    expect(unauth.status).toBe(401);
  });

  it('verifies SHA-256 file integrity and detects hash mismatch', async () => {
    const matchRes = await userAAgent.post(`/api/documents/${docAId}/verify`);
    expect(matchRes.status).toBe(200);
    expect(matchRes.body.verification.status).toBe('match');

    // Simulate tampered stored hash metadata to verify mismatch detection
    const original = await Document.findById(docAId);
    const savedHash = original.sha256Hash;
    original.sha256Hash = '0'.repeat(64);
    await original.save();

    const mismatchRes = await userAAgent.post(`/api/documents/${docAId}/verify`);
    expect(mismatchRes.status).toBe(200);
    expect(mismatchRes.body.verification.status).toBe('mismatch');

    // Restore hash
    original.sha256Hash = savedHash;
    await original.save();
  });

  it('triggers reminder notifications without duplicates across repeated runs', async () => {
    const dueTomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const rec = await Reminder.findOne({ recordId: recordAId });
    rec.dueDate = dueTomorrow;
    rec.triggeredOffsets = [];
    await rec.save();

    const run1 = await processDueReminders(new Date());
    expect(run1.createdCount).toBeGreaterThanOrEqual(1);
    const countAfterRun1 = await Notification.countDocuments({ reminderId: rec._id });

    // Second run must not create duplicate notifications
    const run2 = await processDueReminders(new Date());
    const countAfterRun2 = await Notification.countDocuments({ reminderId: rec._id });
    expect(countAfterRun2).toBe(countAfterRun1);
  });

  it('creates dispute, timeline event, AI fallback draft, and PDF evidence report', async () => {
    const dispRes = await userAAgent.post('/api/disputes').send({
      recordId: recordAId,
      title: 'Warranty Claim Rejected',
      category: 'warranty',
      counterparty: 'TechWorld Electronics',
      disputedAmount: 65000,
      problemDescription: 'Laptop motherboard failed within warranty period.',
      expectedResolution: 'Free warranty repair or replacement.',
    });
    expect(dispRes.status).toBe(201);
    disputeAId = dispRes.body.dispute._id;

    const tlRes = await userAAgent.post(`/api/disputes/${disputeAId}/timeline`).send({
      title: 'Submitted service ticket',
      description: 'Ticket #4412 opened.',
      eventType: 'complaint_sent',
      eventDate: new Date().toISOString(),
    });
    expect(tlRes.status).toBe(201);

    const aiRes = await userAAgent.post(`/api/disputes/${disputeAId}/ai-complaint`).send({
      templateType: 'warranty_claim',
      tone: 'firm',
      consentConfirmed: true,
    });
    expect(aiRes.status).toBe(200);
    expect(aiRes.body.draft.source).toBe('template_fallback');
    expect(aiRes.body.draft.body).toContain('TechWorld Electronics');

    const pdfRes = await userAAgent.get(`/api/disputes/${disputeAId}/report-pdf`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
  });

  it('supports password-protected shared links, download limits, and revocation', async () => {
    const createShare = await userAAgent.post('/api/shares').send({
      resourceType: 'document',
      resourceId: docAId,
      expiresInHours: 24,
      password: 'secret123',
      maxDownloads: 1,
    });
    expect(createShare.status).toBe(201);
    shareToken = createShare.body.rawToken;
    shareLinkId = createShare.body.link._id;

    const pubView = await request(app).get(`/api/shared/${shareToken}`);
    expect(pubView.status).toBe(200);
    expect(pubView.body.requiresPassword).toBe(true);

    const wrongPass = await request(app)
      .post(`/api/shared/${shareToken}/verify`)
      .send({ password: 'wrong' });
    expect(wrongPass.status).toBe(401);

    const rightPass = await request(app)
      .post(`/api/shared/${shareToken}/verify`)
      .send({ password: 'secret123' });
    expect(rightPass.status).toBe(200);
    expect(rightPass.body.document.displayName).toBe('invoice.pdf');

    const dl1 = await request(app)
      .get(`/api/shared/${shareToken}/file`)
      .set('x-share-password', 'secret123');
    expect(dl1.status).toBe(200);

    // Second download blocked by maxDownloads=1
    const dl2 = await request(app)
      .get(`/api/shared/${shareToken}/file`)
      .set('x-share-password', 'secret123');
    expect(dl2.status).toBe(410);

    // Revoke link
    const revoke = await userAAgent.post(`/api/shares/${shareLinkId}/revoke`);
    expect(revoke.status).toBe(200);

    const afterRevoke = await request(app).get(`/api/shared/${shareToken}`);
    expect(afterRevoke.status).toBe(410);
  });

  it('allows uploading PNG before/after photos and populates dashboard stats', async () => {
    const uploadPng = await userAAgent
      .post('/api/documents')
      .field('recordId', recordAId)
      .field('documentType', 'before_photo')
      .field('pairGroupId', 'laptop-check')
      .field('pairRole', 'before')
      .attach('files', SAMPLE_PNG, 'before.png');
    expect(uploadPng.status).toBe(201);

    const dash = await userAAgent.get('/api/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.body.stats.totalRecords).toBe(1);
    expect(dash.body.stats.activeDisputes).toBe(1);
    expect(dash.body.stats.storageUsedBytes).toBeGreaterThan(0);
  });
});
