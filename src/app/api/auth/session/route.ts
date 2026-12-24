import { NextResponse } from "next/server";
import {
  DEVICE_COOKIE_NAME,
  getOrCreateDeviceSessionId,
  readDeviceSessionId,
} from "@/lib/security";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sessionRegisterSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = sessionRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Permintaan tidak valid." }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();
    if (authErr || !user) {
      return NextResponse.json({ ok: false, code: "UNAUTHENTICATED" }, { status: 401 });
    }

    // Cek apakah akun ini adalah admin
    const { data: adminRole } = await supabase
      .from("admin_roles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminRole) {
      return NextResponse.json({ ok: true, isAdmin: true });
    }

    const deviceSid = await getOrCreateDeviceSessionId();
    const userAgent = request.headers.get("user-agent") || "Browser";
    const fallbackLabel = userAgent.includes("Mobile")
      ? "Ponsel · Browser"
      : "Komputer · Browser";

    const { data: rpcRes, error: rpcErr } = await supabase.rpc(
      "register_or_replace_device_session",
      {
        p_auth_session_id: deviceSid,
        p_device_label: parsed.data.deviceLabel || fallbackLabel,
        p_replace_session_id: parsed.data.replaceSessionId ?? null,
      }
    );

    if (rpcErr) {
      return NextResponse.json(
        { ok: false, error: "Gagal memeriksa sesi perangkat." },
        { status: 500 }
      );
    }

    const res = NextResponse.json(rpcRes);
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

export async function DELETE() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const deviceSid = await readDeviceSessionId();

    if (user && deviceSid) {
      await supabase
        .from("device_sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .eq("auth_session_id", deviceSid)
        .is("revoked_at", null);
    }

    await supabase.auth.signOut();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
