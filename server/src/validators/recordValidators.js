import { z } from 'zod';
import { RECORD_CATEGORIES } from '../models/Record.js';

const optionalDateString = z
  .union([z.string(), z.date(), z.null(), z.undefined()])
  .transform((val) => {
    if (!val) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  });

const optionalNumber = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === '' || val === null || val === undefined) return null;
    const n = Number(val);
    return Number.isNaN(n) ? null : n;
  });

export const electronicsDetailsSchema = z.object({
  productName: z.string().trim().min(1, 'Product name is required.').max(140),
  brand: z.string().trim().max(80).optional().default(''),
  modelNumber: z.string().trim().max(80).optional().default(''),
  serialNumber: z.string().trim().max(100).optional().default(''),
  sellerName: z.string().trim().max(120).optional().default(''),
  invoiceNumber: z.string().trim().max(80).optional().default(''),
  purchaseDate: optionalDateString,
  purchaseAmount: optionalNumber,
  warrantyExpiryDate: optionalDateString,
});

export const rentalDetailsSchema = z.object({
  propertyName: z.string().trim().min(1, 'Property or PG name is required.').max(140),
  propertyAddress: z.string().trim().max(300).optional().default(''),
  ownerName: z.string().trim().max(120).optional().default(''),
  ownerContact: z.string().trim().max(80).optional().default(''),
  joiningDate: optionalDateString,
  agreementExpiryDate: optionalDateString,
  monthlyRent: optionalNumber,
  securityDeposit: optionalNumber,
  noticePeriodDays: optionalNumber,
  rentDueDay: z
    .union([z.number().int().min(1).max(31), z.string(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === '' || v === null || v === undefined) return null;
      const n = parseInt(v, 10);
      return Number.isNaN(n) ? null : Math.min(31, Math.max(1, n));
    }),
  expectedRefundDate: optionalDateString,
});

export const repairDetailsSchema = z.object({
  itemName: z.string().trim().min(1, 'Product or service name is required.').max(140),
  serviceProvider: z.string().trim().max(120).optional().default(''),
  serviceCenterContact: z.string().trim().max(80).optional().default(''),
  repairDate: optionalDateString,
  repairCost: optionalNumber,
  expectedDeliveryDate: optionalDateString,
  serviceWarrantyExpiry: optionalDateString,
  serviceStatus: z
    .enum(['submitted', 'in_progress', 'ready', 'delivered', 'issue_reported'])
    .optional()
    .default('submitted'),
});

export const otherDetailsSchema = z.object({
  documentType: z.string().trim().max(80).optional().default('General Document'),
  description: z.string().trim().max(1000).optional().default(''),
  relevantDate: optionalDateString,
  expiryDate: optionalDateString,
});

const categorySchemas = {
  electronics: electronicsDetailsSchema,
  rental: rentalDetailsSchema,
  repair: repairDetailsSchema,
  other: otherDetailsSchema,
};

export const createRecordSchema = z
  .object({
    category: z.enum(RECORD_CATEGORIES),
    title: z.string().trim().min(1, 'Record title is required.').max(160),
    notes: z.string().trim().max(4000).optional().default(''),
    tags: z.array(z.string().trim().max(40)).max(20).optional().default([]),
    details: z.record(z.any()).default({}),
  })
  .superRefine((data, ctx) => {
    const schema = categorySchemas[data.category];
    const parsed = schema.safeParse(data.details || {});
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['details', ...issue.path],
          message: issue.message,
        });
      }
    }
  });

export const updateRecordSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  notes: z.string().trim().max(4000).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  details: z.record(z.any()).optional(),
  isArchived: z.boolean().optional(),
});

export function normalizeRecordFields(category, details) {
  const schema = categorySchemas[category];
  const parsedDetails = schema.parse(details || {});

  let primaryDate = null;
  let expiryDate = null;
  let amount = null;

  if (category === 'electronics') {
    primaryDate = parsedDetails.purchaseDate;
    expiryDate = parsedDetails.warrantyExpiryDate;
    amount = parsedDetails.purchaseAmount;
  } else if (category === 'rental') {
    primaryDate = parsedDetails.joiningDate;
    expiryDate = parsedDetails.agreementExpiryDate || parsedDetails.expectedRefundDate;
    amount = parsedDetails.securityDeposit ?? parsedDetails.monthlyRent;
  } else if (category === 'repair') {
    primaryDate = parsedDetails.repairDate;
    expiryDate = parsedDetails.serviceWarrantyExpiry || parsedDetails.expectedDeliveryDate;
    amount = parsedDetails.repairCost;
  } else {
    primaryDate = parsedDetails.relevantDate;
    expiryDate = parsedDetails.expiryDate;
  }

  return { parsedDetails, primaryDate, expiryDate, amount };
}
