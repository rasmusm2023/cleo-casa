import { z } from "zod";

export const bookingRequestSchema = z.object({
  language: z.string().min(2).max(8),
  arrival: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  departure: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.number().int().min(1).max(99),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().regex(/^[0-9+().\-\s]{6,40}$/),
  message: z.string().trim().max(2000).optional().default(""),
  rulesAccepted: z.literal(true),
  privacyAccepted: z.literal(true),
  companyWebsite: z.string().optional().default(""),
});

export type BookingPayload = z.infer<typeof bookingRequestSchema>;
