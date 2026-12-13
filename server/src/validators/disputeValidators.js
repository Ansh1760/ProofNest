import { z } from 'zod';
import { DISPUTE_CATEGORIES, DISPUTE_STATUSES } from '../models/Dispute.js';

export const createDisputeSchema = z.object({
  recordId: z.string().min(1, 'Related record is required.'),
  title: z.string().trim().min(2, 'Dispute title is required.').max(180),
  category: z.enum(DISPUTE_CATEGORIES),
  counterparty: z.string().trim().min(1, 'Person or company involved is required.').max(160),
  disputedAmount: z.number().min(0).optional().default(0),
  problemDescription: z.string().trim().min(5, 'Problem description is required.').max(5000),
  expectedResolution: z.string().trim().min(2, 'Expected resolution is required.').max(2000),
  supportingDocumentIds: z.array(z.string()).optional().default([]),
  notes: z.string().trim().max(4000).optional().default(''),
});

export const updateDisputeSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  counterparty: z.string().trim().min(1).max(160).optional(),
  disputedAmount: z.number().min(0).optional(),
  problemDescription: z.string().trim().min(5).max(5000).optional(),
  expectedResolution: z.string().trim().min(2).max(2000).optional(),
  status: z.enum(DISPUTE_STATUSES).optional(),
  supportingDocumentIds: z.array(z.string()).optional(),
  notes: z.string().trim().max(4000).optional(),
});

export const timelineEventSchema = z.object({
  title: z.string().trim().min(2, 'Event title is required.').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  eventType: z
    .enum([
      'incident',
      'payment',
      'complaint_sent',
      'response_received',
      'follow_up',
      'document_added',
      'status_change',
      'resolution',
      'other',
    ])
    .optional()
    .default('other'),
  eventDate: z.string().refine((v) => !Number.isNaN(new Date(v).getTime()), 'Valid event date required.'),
  documentIds: z.array(z.string()).optional().default([]),
});

export const aiComplaintSchema = z.object({
  templateType: z.enum([
    'warranty_claim',
    'deposit_refund',
    'repair_complaint',
    'payment_refund',
    'follow_up',
    'general_complaint',
  ]),
  tone: z.enum(['professional', 'polite', 'firm']).default('professional'),
  consentConfirmed: z.boolean().refine((v) => v === true, {
    message: 'Explicit user consent is required before generating an AI draft.',
  }),
  includePersonalDetails: z.boolean().optional().default(false),
});
