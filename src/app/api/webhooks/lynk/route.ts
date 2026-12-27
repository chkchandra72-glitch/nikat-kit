import { NextResponse } from "next/server";
import {
  matchesProductFilter,
  parseLynkWebhookPayload,
  verifyLynkSignature,
} from "@/lib/lynk";
import { isSmtpConfigured, sendLicenseWelcomeEmail } from "@/lib/mailer";
import { generateLicenseCode, hashLicenseCode } from "@/lib/security";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const merchantKey = process.env.LYNK_MERCHANT_KEY?.trim();
  if (!merchantKey) {
    return NextResponse.json(
      { error: "LYNK_MERCHANT_KEY belum dikonfigurasi di server." },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = parseLynkWebhookPayload(jsonBody);
  const sigValid = verifyLynkSignature({
    rawBody,
    signatureHeader: request.headers.get("x-lynk-signature"),
    merchantKey,
    parsed,
  });

  if (!sigValid) {
    console.warn("[lynk-webhook] 401 invalid signature", {
      event: parsed.event,
      hasSigHeader: Boolean(request.headers.get("x-lynk-signature")),
      hasRefId: Boolean(parsed.refId),
      hasMessageId: Boolean(parsed.messageId),
      hasGrandTotal: parsed.grandTotal !== null,
    });
    return NextResponse.json({ error: "Signature webhook tidak valid." }, { status: 401 });
  }

  if (!parsed.isPaymentSuccess) {
    console.info("[lynk-webhook] ignored non-paid event:", {
      event: parsed.event,
      refId: parsed.refId,
    });
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: `Event ${parsed.event || "unknown"} bukan konfirmasi pembayaran lunas.`,
    });
  }

  if (!matchesProductFilter(parsed.itemTitles, process.env.LYNK_PRODUCT_FILTER)) {
    console.info("[lynk-webhook] ignored product filter:", {
      itemTitles: parsed.itemTitles,
      refId: parsed.refId,
    });
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: "Produk tidak cocok dengan LYNK_PRODUCT_FILTER.",
    });
  }

  const emailNorm = parsed.customerEmail;
  if (!emailNorm || !emailNorm.includes("@")) {
    return NextResponse.json(
      { error: "Email pembeli tidak ditemukan pada payload Lynk.id." },
      { status: 400 }
    );
  }

  const refRaw = parsed.refId || parsed.messageId;
  if (!refRaw) {
    return NextResponse.json(
      { error: "refId atau message_id tidak ditemukan pada payload Lynk.id." },
      { status: 400 }
    );
  }

  const orderRef = refRaw.toUpperCase().startsWith("LYNK-")
    ? refRaw.toUpperCase()
    : `LYNK-${refRaw}`;

  const serviceClient = createAdminSupabaseClient();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://nikat-kit.vercel.app").replace(
    /\/+$/,
    ""
  );

  // Idempotensi 1: jika transaksi refId yang sama dikirim ulang oleh Lynk.id, jangan proses ulang
  const { data: existingOrder } = await serviceClient
    .from("licenses")
    .select("id")
    .eq("order_ref", orderRef)
    .maybeSingle();

  if (existingOrder) {
    return NextResponse.json({ ok: true, duplicate: true, orderRef });
  }

  // Idempotensi 2: jangan menimpa akun pembeli yang sudah terdaftar sebelumnya
  const { data: existingEmail } = await serviceClient
    .from("licenses")
    .select("id, order_ref")
    .eq("email", emailNorm)
    .maybeSingle();

  if (existingEmail) {
    await serviceClient.from("license_events").insert({
      license_id: existingEmail.id,
      actor_user_id: null,
      action: "lynk_duplicate_email",
      reason: `Pembelian baru ${orderRef} memakai email yang sudah memiliki lisensi (${existingEmail.order_ref}). Perlu tindak lanjut admin.`,
    });
    return NextResponse.json({
      ok: true,
      alreadyRegistered: true,
      orderRef,
    });
  }

  const rawCode = generateLicenseCode();
  const digest = hashLicenseCode(rawCode);
  const redirectTo = `${appUrl}/auth/callback?next=/reset-password`;
  const smtpReady = isSmtpConfigured();

  let targetUserId: string | null = null;
  let setupUrl = appUrl;
  let emailDelivered = false;
  let deliveryDetail = "";

  if (smtpReady) {
    // Buat user + dapatkan token tautan penetapan kata sandi tanpa terlimit kuota email Supabase
    const { data: linkData, error: linkErr } = await serviceClient.auth.admin.generateLink({
      type: "invite",
      email: emailNorm,
      options: { redirectTo },
    });

    if (!linkErr && linkData?.user) {
      targetUserId = linkData.user.id;
      const hashedToken = linkData.properties?.hashed_token;
      setupUrl = hashedToken
        ? `${appUrl}/auth/callback?token_hash=${encodeURIComponent(hashedToken)}&type=invite&next=/reset-password`
        : linkData.properties?.action_link || redirectTo;
    } else {
      // Jika email sudah ada di auth.users namun belum memiliki lisensi, coba recovery link
      const { data: recData } = await serviceClient.auth.admin.generateLink({
        type: "recovery",
        email: emailNorm,
        options: { redirectTo },
      });
      if (recData?.user) {
        targetUserId = recData.user.id;
        const hashedToken = recData.properties?.hashed_token;
        setupUrl = hashedToken
          ? `${appUrl}/auth/callback?token_hash=${encodeURIComponent(hashedToken)}&type=recovery&next=/reset-password`
          : recData.properties?.action_link || redirectTo;
      }
    }

    if (!targetUserId) {
      return NextResponse.json(
        { error: "Gagal menyiapkan akun Auth pembeli di Supabase." },
        { status: 500 }
      );
    }

    const mailRes = await sendLicenseWelcomeEmail({
      toEmail: emailNorm,
      customerName: parsed.customerName,
      orderRef,
      licenseCode: rawCode,
      setupUrl,
      appUrl,
    });
    emailDelivered = mailRes.ok;
    if (!mailRes.ok) {
      console.error("[lynk-webhook] SMTP send failed:", mailRes.error);
    }
    deliveryDetail = mailRes.ok
      ? "Email kode lisensi & link sandi terkirim via SMTP"
      : `SMTP gagal: ${mailRes.error ?? "unknown"}`;
  } else {
    // Fallback jika SMTP belum diatur: tetap buat akun via Supabase invite
    const { data: inviteData, error: inviteErr } =
      await serviceClient.auth.admin.inviteUserByEmail(emailNorm, { redirectTo });
    if (!inviteErr && inviteData?.user) {
      targetUserId = inviteData.user.id;
      emailDelivered = true;
      deliveryDetail = "Undangan Supabase terkirim (SMTP belum diatur untuk kirim kode lisensi)";
    } else {
      const { data: createdUser, error: createErr } =
        await serviceClient.auth.admin.createUser({
          email: emailNorm,
          email_confirm: false,
        });
      if (createErr || !createdUser.user) {
        return NextResponse.json(
          { error: "Gagal membuat akun pembeli." },
          { status: 500 }
        );
      }
      targetUserId = createdUser.user.id;
      emailDelivered = false;
      deliveryDetail = "Akun dibuat, namun SMTP belum diatur";
    }
  }

  const { data: newLic, error: licErr } = await serviceClient
    .from("licenses")
    .insert({
      user_id: targetUserId,
      order_ref: orderRef,
      email: emailNorm,
      code_digest: digest,
      status: "available",
    })
    .select("id")
    .single();

  if (licErr || !newLic) {
    return NextResponse.json(
      { error: "Gagal menyimpan data lisensi pembeli." },
      { status: 500 }
    );
  }

  await serviceClient.from("license_events").insert({
    license_id: newLic.id,
    actor_user_id: null,
    action: "created_via_lynk",
    reason: `Webhook Lynk.id · Ref ${orderRef} · ${deliveryDetail}`,
  });

  console.info("[lynk-webhook] provisioned:", {
    orderRef,
    emailDelivered,
    smtpReady,
  });

  return NextResponse.json({
    ok: true,
    orderRef,
    emailDelivered,
  });
}
