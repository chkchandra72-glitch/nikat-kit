import { z } from "zod";

export const claimCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(6, "Kode lisensi terlalu pendek.")
    .max(64, "Kode lisensi terlalu panjang."),
  deviceLabel: z.string().trim().max(100).optional(),
});

export const sessionRegisterSchema = z.object({
  deviceLabel: z.string().trim().max(100).optional(),
  replaceSessionId: z.string().uuid().optional().nullable(),
});

export const adminCreateBuyerSchema = z.object({
  action: z.literal("create_buyer"),
  email: z.string().trim().email("Format email tidak valid."),
  orderRef: z.string().trim().min(3, "Referensi pesanan wajib diisi.").max(80),
});

export const adminResendSchema = z.object({
  action: z.literal("resend_access"),
  licenseId: z.string().uuid(),
});

export const adminRotateCodeSchema = z.object({
  action: z.literal("rotate_code"),
  licenseId: z.string().uuid(),
});

export const adminToggleStatusSchema = z.object({
  action: z.enum(["suspend", "restore"]),
  licenseId: z.string().uuid(),
  reason: z.string().trim().min(3, "Alasan wajib diisi untuk catatan audit.").max(300),
});

export const adminLicenseActionSchema = z.discriminatedUnion("action", [
  adminCreateBuyerSchema,
  adminResendSchema,
  adminRotateCodeSchema,
  adminToggleStatusSchema,
]);

export const adminAnnouncementSchema = z.object({
  title: z.string().trim().min(2, "Judul wajib diisi.").max(120),
  body: z.string().trim().min(3, "Isi pengumuman wajib diisi.").max(1000),
  isPublished: z.boolean().optional(),
});

export const onboardingSchema = z.object({
  coupleName: z.string().trim().min(2, "Nama pasangan wajib diisi.").max(80),
  primaryEventName: z.string().trim().min(2, "Nama acara utama wajib diisi.").max(60),
  primaryEventDate: z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
  timezone: z.enum(["WIB", "WITA", "WIT"]),
  location: z.string().trim().max(160),
  budgetCap: z.number().int().min(0),
  targetGuestCount: z.number().int().min(0),
});

export const paymentSchema = z.object({
  budgetItemId: z.string().min(1),
  vendorId: z.string().nullable(),
  installmentId: z.string().nullable(),
  title: z.string().trim().min(1).max(160),
  amount: z.number().int().positive("Nominal harus lebih dari nol."),
  paidAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source: z.enum(["savings", "other"]),
  idempotencyKey: z.string().min(4).max(120),
});
