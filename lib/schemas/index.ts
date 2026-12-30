/**
 * PharmacieOS — Schémas de validation JSON d'échange (livrable #2)
 *
 * Schémas Zod pour la validation des requêtes et réponses des API.
 * Sert de contrat d'échange entre le frontend et le backend, et de base
 * pour la sérialisation/désérialisation des données côté client (local-first).
 */

import { z } from "zod";

// ============================================================
// MODULE 1 — PORTAIL OFFICINE
// ============================================================

export const PharmacyStatusSchema = z.enum([
  "OPEN",
  "ON_DUTY",
  "TEMPORARILY_CLOSED",
  "CLOSED",
]);
export type PharmacyStatus = z.infer<typeof PharmacyStatusSchema>;

export const PharmacyHoursSchema = z.object({
  dayOfWeek: z.number().int().min(1).max(7),
  openTime: z.string().nullable(),
  closeTime: z.string().nullable(),
  isClosed: z.boolean(),
});
export type PharmacyHoursInput = z.infer<typeof PharmacyHoursSchema>;

export const PharmacyStatusPatchSchema = z.object({
  status: PharmacyStatusSchema.optional(),
  statusMessage: z.string().max(140).optional().nullable(),
  reopeningAt: z.string().datetime().optional().nullable(),
  gardeStartAt: z.string().datetime().optional().nullable(),
  gardeEndAt: z.string().datetime().optional().nullable(),
  pharmacyHours: z.array(PharmacyHoursSchema).optional(),
});
export type PharmacyStatusPatchInput = z.infer<typeof PharmacyStatusPatchSchema>;

// Réponse GET /api/officine/statut
export const PharmacyResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string().nullable(),
  status: PharmacyStatusSchema,
  statusMessage: z.string().nullable(),
  statusUpdatedAt: z.string().datetime().nullable(),
  reopeningAt: z.string().datetime().nullable(),
  gardeStartAt: z.string().datetime().nullable(),
  gardeEndAt: z.string().datetime().nullable(),
  pharmacyHours: z.array(
    z.object({
      id: z.string(),
      dayOfWeek: z.number(),
      openTime: z.string().nullable(),
      closeTime: z.string().nullable(),
      isClosed: z.boolean(),
    })
  ),
  pharmacyExceptions: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      startDate: z.string().datetime(),
      endDate: z.string().datetime(),
      isClosed: z.boolean(),
    })
  ),
});
export type PharmacyResponse = z.infer<typeof PharmacyResponseSchema>;

// ============================================================
// MODULE 2 — COMMANDES
// ============================================================

export const OrderLineItemInputSchema = z.object({
  productId: z.string(),
  batchId: z.string().optional().nullable(),
  quantity: z.number().int().positive(),
  unitPriceXof: z.number().int().nonnegative(),
  costPriceXof: z.number().int().nonnegative().optional(),
  discountXof: z.number().int().nonnegative().default(0),
});
export type OrderLineItemInput = z.infer<typeof OrderLineItemInputSchema>;

export const OrderCreateSchema = z.object({
  pharmacyId: z.string(),
  pickupMode: z.enum(["CLICK_COLLECT", "HOME_DELIVERY"]),
  deliveryAddress: z.string().optional().nullable(),
  deliveryLat: z.number().optional().nullable(),
  deliveryLng: z.number().optional().nullable(),
  deliveryFeeXof: z.number().int().nonnegative().default(0),
  paymentMethod: z.enum([
    "CASH",
    "MTN_MOMO",
    "MOOV_MONEY",
    "CELTIIS_CASH",
    "CARD",
    "INSURANCE_THIRD_PARTY",
    "PAYMENT_ON_DELIVERY",
  ]),
  prescriptionIds: z.array(z.string()).default([]),
  lineItems: z.array(OrderLineItemInputSchema).min(1),
});
export type OrderCreateInput = z.infer<typeof OrderCreateSchema>;

// ============================================================
// MODULE 3 — URGENCE / SOS
// ============================================================

export const MedicalProfileInputSchema = z.object({
  bloodGroup: z.string().optional().nullable(),
  allergies: z.string().optional().nullable(),
  chronicDiseases: z.string().optional().nullable(),
  treatments: z.string().optional().nullable(),
  contraindications: z.string().optional().nullable(),
  emergencyContactName: z.string().optional().nullable(),
  emergencyContactPhone: z.string().optional().nullable(),
});
export type MedicalProfileInput = z.infer<typeof MedicalProfileInputSchema>;

export const EmergencyAlertInputSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  neighborhood: z.string().optional().nullable(),
});
export type EmergencyAlertInput = z.infer<typeof EmergencyAlertInputSchema>;

// ============================================================
// MODULE 4 — AVIS / ÉVALUATION
// ============================================================

export const ReviewCreateSchema = z.object({
  pharmacyId: z.string(),
  orderId: z.string().optional().nullable(),
  ratingWelcome: z.number().int().min(1).max(5),
  ratingService: z.number().int().min(1).max(5),
  ratingSpeed: z.number().int().min(1).max(5),
  ratingAvailability: z.number().int().min(1).max(5),
  comment: z.string().optional().nullable(),
});
export type ReviewCreateInput = z.infer<typeof ReviewCreateSchema>;

export const ReviewResponseCreateSchema = z.object({
  reviewId: z.string(),
  response: z.string().min(1),
});
export type ReviewResponseCreateInput = z.infer<typeof ReviewResponseCreateSchema>;

// ============================================================
// UTILITAIRES
// ============================================================

export const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});
export type PaginationInput = z.infer<typeof PaginationSchema>;
