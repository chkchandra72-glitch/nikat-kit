import { NextResponse } from "next/server";
import {
  generateLicenseCode,
  hashLicenseCode,
  requireAdminUser,
} from "@/lib/security";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { adminLicenseActionSchema } from "@/lib/validation";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Akses admin ditolak." }, { status: 403 });
  }

  const serviceClient = createAdminSupabaseClient();

  const [licensesRes, eventsRes, announcementsRes] = await Promise.all([
    serviceClient
      .from("licenses")
      .select(
        "id, user_id, order_ref, email, status, previous_status, claimed_at, suspended_reason, suspended_at, created_at"
      )
      .order("created_at", { ascending: false }),
    serviceClient
      .from("license_events")
      .select("id, license_id, action, reason, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    serviceClient
      .from("announcements")
      .select("id, title, body, published_at, is_published")
      .order("published_at", { ascending: false }),
  ]);

  if (licensesRes.error) {
    return NextResponse.json(
      { error: `Gagal membaca tabel licenses: ${licensesRes.error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    licenses: licensesRes.data ?? [],
    events: eventsRes.data ?? [],
    announcements: announcementsRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Akses admin ditolak." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminLicenseActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const serviceClient = createAdminSupabaseClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const payload = parsed.data;

  if (payload.action === "create_buyer") {
    const emailNorm = payload.email.toLowerCase();

    // Cek duplikasi order_ref
    const { data: existingOrder } = await serviceClient
      .from("licenses")
      .select("id, email, status, order_ref")
      .eq("order_ref", payload.orderRef)
      .maybeSingle();

    if (existingOrder) {
      return NextResponse.json(
        {
          error: `Referensi pesanan ${payload.orderRef} sudah terdaftar untuk ${existingOrder.email} (status: ${existingOrder.status}).`,
        },
        { status: 409 }
      );
    }

    // Cek apakah email sudah memiliki lisensi / akun (jangan menimpa akun atau pernikahan)
    const { data: existingByEmail } = await serviceClient
      .from("licenses")
      .select("id, order_ref, status")
      .eq("email", emailNorm)
      .maybeSingle();

    if (existingByEmail) {
      return NextResponse.json(
        {
          error: `Email ${emailNorm} sudah terdaftar pada referensi ${existingByEmail.order_ref} (status: ${existingByEmail.status}). Gunakan fitur Kirim Ulang Tautan bila diperlukan.`,
        },
        { status: 409 }
      );
    }

    // Buat akun pembeli tanpa password yang diketahui admin, lalu kirim tautan penetapan password via email
    const { data: inviteData, error: inviteErr } =
      await serviceClient.auth.admin.inviteUserByEmail(emailNorm, {
        redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
      });

    let targetUserId = inviteData?.user?.id ?? null;
    let emailDelivered = !inviteErr;

    if (inviteErr || !targetUserId) {
      // Jika email gagal terkirim saat invite atau user auth sudah ada, periksa daftar auth user
      const { data: createdUser, error: createErr } =
        await serviceClient.auth.admin.createUser({
          email: emailNorm,
          email_confirm: false,
        });
      if (createErr || !createdUser.user) {
        return NextResponse.json(
          { error: createErr?.message || "Gagal menyiapkan akun pembeli." },
          { status: 500 }
        );
      }
      targetUserId = createdUser.user.id;
      emailDelivered = false;
    }

    const rawCode = generateLicenseCode();
    const digest = hashLicenseCode(rawCode);

    const { data: newLic, error: licErr } = await serviceClient
      .from("licenses")
      .insert({
        user_id: targetUserId,
        order_ref: payload.orderRef,
        email: emailNorm,
        code_digest: digest,
        status: "available",
      })
      .select("id, email, order_ref, status, created_at")
      .single();

    if (licErr || !newLic) {
      return NextResponse.json(
        { error: "Gagal menyimpan lisensi baru." },
        { status: 500 }
      );
    }

    await serviceClient.from("license_events").insert({
      license_id: newLic.id,
      actor_user_id: admin.user.id,
      action: "created",
      reason: `Ref ${payload.orderRef} · Email tautan ${emailDelivered ? "terkirim" : "perlu kirim ulang"}`,
    });

    return NextResponse.json({
      ok: true,
      license: newLic,
      oneTimeCode: rawCode,
      emailDelivered,
    });
  }

  if (payload.action === "resend_access") {
    const { data: lic } = await serviceClient
      .from("licenses")
      .select("id, email, order_ref")
      .eq("id", payload.licenseId)
      .maybeSingle();

    if (!lic) {
      return NextResponse.json({ error: "Lisensi tidak ditemukan." }, { status: 404 });
    }

    const { error: resetErr } = await serviceClient.auth.resetPasswordForEmail(lic.email, {
      redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
    });

    if (resetErr) {
      return NextResponse.json(
        { error: "Gagal mengirim ulang email tautan kata sandi. Periksa pengaturan SMTP." },
        { status: 502 }
      );
    }

    await serviceClient.from("license_events").insert({
      license_id: lic.id,
      actor_user_id: admin.user.id,
      action: "resend_link",
      reason: "Kirim ulang tautan penetapan/pemulihan kata sandi",
    });

    return NextResponse.json({ ok: true });
  }

  if (payload.action === "rotate_code") {
    const { data: lic } = await serviceClient
      .from("licenses")
      .select("id, status")
      .eq("id", payload.licenseId)
      .maybeSingle();

    if (!lic) {
      return NextResponse.json({ error: "Lisensi tidak ditemukan." }, { status: 404 });
    }
    if (lic.status !== "available") {
      return NextResponse.json(
        { error: "Kode yang sudah diklaim tidak dapat diganti. Gunakan pemulihan kata sandi." },
        { status: 400 }
      );
    }

    const rawCode = generateLicenseCode();
    const digest = hashLicenseCode(rawCode);

    await serviceClient
      .from("licenses")
      .update({ code_digest: digest })
      .eq("id", lic.id);

    await serviceClient.from("license_events").insert({
      license_id: lic.id,
      actor_user_id: admin.user.id,
      action: "code_rotated",
      reason: "Penggantian kode yang belum diklaim (kode lama gugur)",
    });

    return NextResponse.json({ ok: true, oneTimeCode: rawCode });
  }

  if (payload.action === "suspend" || payload.action === "restore") {
    const { data: lic } = await serviceClient
      .from("licenses")
      .select("id, status, previous_status")
      .eq("id", payload.licenseId)
      .maybeSingle();

    if (!lic) {
      return NextResponse.json({ error: "Lisensi tidak ditemukan." }, { status: 404 });
    }

    if (payload.action === "suspend") {
      if (lic.status === "suspended") {
        return NextResponse.json({ error: "Lisensi sudah berstatus nonaktif." }, { status: 400 });
      }
      await serviceClient
        .from("licenses")
        .update({
          previous_status: lic.status,
          status: "suspended",
          suspended_reason: payload.reason,
          suspended_at: new Date().toISOString(),
        })
        .eq("id", lic.id);

      await serviceClient.from("license_events").insert({
        license_id: lic.id,
        actor_user_id: admin.user.id,
        action: "suspended",
        reason: payload.reason,
      });
    } else {
      const restoredStatus = lic.previous_status || "active";
      await serviceClient
        .from("licenses")
        .update({
          status: restoredStatus,
          previous_status: null,
          suspended_reason: null,
          suspended_at: null,
        })
        .eq("id", lic.id);

      await serviceClient.from("license_events").insert({
        license_id: lic.id,
        actor_user_id: admin.user.id,
        action: "restored",
        reason: payload.reason,
      });
    }

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
}
