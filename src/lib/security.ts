import crypto from "node:crypto";
import { cookies } from "next/headers";
import { createServerSupabaseClient } from "./supabase/server";

export const DEVICE_COOKIE_NAME = "nk_device_sid";

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function generateLicenseCode(): string {
  const bytes = crypto.randomBytes(12);
  let raw = "";
  for (let i = 0; i < 12; i++) {
    raw += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `NK-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export function hashLicenseCode(code: string): string {
  const secret = process.env.LICENSE_HMAC_SECRET || "dev-fallback-secret-change-in-production";
  const normalized = code.trim().toUpperCase();
  return crypto.createHmac("sha256", secret).update(normalized).digest("hex");
}

export async function getOrCreateDeviceSessionId(): Promise<string> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
  if (existing && existing.length >= 16) return existing;

  const created = crypto.randomUUID();
  try {
    cookieStore.set(DEVICE_COOKIE_NAME, created, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365 * 2,
    });
  } catch {
    // Abaikan jika dipanggil di Server Component tanpa mutasi cookie
  }
  return created;
}

export async function readDeviceSessionId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(DEVICE_COOKIE_NAME)?.value ?? null;
}

export async function requireAdminUser() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const { data: role } = await supabase
    .from("admin_roles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!role) return null;
  return { user, supabase };
}

export interface CustomerAuthContext {
  userId: string;
  email: string;
  licenseId: string;
  licenseStatus: "available" | "active" | "suspended";
  weddingId: string | null;
  deviceSessionId: string | null;
  deviceRegistered: boolean;
}

export async function getCustomerAuthContext(): Promise<CustomerAuthContext | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  // Pastikan admin tidak mengakses route planner pelanggan (L07)
  const { data: adminRole } = await supabase
    .from("admin_roles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (adminRole) return null;

  const { data: license } = await supabase
    .from("licenses")
    .select("id, status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!license) return null;

  const deviceSid = await readDeviceSessionId();
  let deviceRegistered = false;
  if (deviceSid && license.status === "active") {
    const { data: sessionRow } = await supabase
      .from("device_sessions")
      .select("id")
      .eq("license_id", license.id)
      .eq("auth_session_id", deviceSid)
      .is("revoked_at", null)
      .maybeSingle();
    deviceRegistered = Boolean(sessionRow);
  }

  let weddingId: string | null = null;
  if (license.status === "active" && deviceRegistered) {
    const { data: wedding } = await supabase
      .from("weddings")
      .select("id")
      .eq("license_id", license.id)
      .maybeSingle();
    weddingId = wedding?.id ?? null;
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    licenseId: license.id,
    licenseStatus: license.status as CustomerAuthContext["licenseStatus"],
    weddingId,
    deviceSessionId: deviceSid,
    deviceRegistered,
  };
}
