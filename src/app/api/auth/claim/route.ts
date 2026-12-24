import { NextResponse } from "next/server";
import {
  DEVICE_COOKIE_NAME,
  getOrCreateDeviceSessionId,
  hashLicenseCode,
} from "@/lib/security";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { claimCodeSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = claimCodeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Kode belum bisa digunakan. Periksa kode dan email pembelian." },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ ok: false, code: "UNAUTHENTICATED" }, { status: 401 });
    }

    const deviceSid = await getOrCreateDeviceSessionId();
    const codeDigest = hashLicenseCode(parsed.data.code);
    const userAgent = request.headers.get("user-agent") || "Browser";
    const fallbackLabel = userAgent.includes("Mobile")
      ? "Ponsel · Browser"
      : "Komputer · Browser";

    const { data: rpcRes, error } = await supabase.rpc(
      "claim_license_and_init_planner",
      {
        p_code_digest: codeDigest,
        p_auth_session_id: deviceSid,
        p_device_label: parsed.data.deviceLabel || fallbackLabel,
      }
    );

    if (error || !rpcRes) {
      return NextResponse.json(
        { ok: false, error: "Gagal memverifikasi kode lisensi." },
        { status: 500 }
      );
    }

    if (!rpcRes.ok) {
      const code = rpcRes.code;
      const msg =
        code === "SUSPENDED"
          ? "Lisensi akun ini sedang ditangguhkan."
          : code === "RATE_LIMITED"
          ? "Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi."
          : code === "DEVICE_LIMIT_REACHED"
          ? "Dua perangkat sudah aktif. Pilih satu untuk dikeluarkan."
          : "Kode belum bisa digunakan. Periksa kode dan email pembelian.";
      return NextResponse.json({ ok: false, code, error: msg }, { status: 400 });
    }

    const res = NextResponse.json({ ok: true, weddingId: rpcRes.wedding_id });
    res.cookies.set(DEVICE_COOKIE_NAME, deviceSid, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365 * 2,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Kesalahan server." }, { status: 500 });
  }
}
