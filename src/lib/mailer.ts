import nodemailer from "nodemailer";

const DEFAULT_EMAIL_LOGO =
  "https://vwxpgcdtpkzffstplsgj.supabase.co/storage/v1/object/public/public-assets/nikahkit-email-logo.png";

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function createSmtpTransport() {
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.replace(/\s+/g, "");
  const isGmail = user.toLowerCase().endsWith("@gmail.com") || user.toLowerCase().endsWith("@googlemail.com");
  const host = process.env.SMTP_HOST?.trim() || (isGmail ? "smtp.gmail.com" : "");
  const port = Number(process.env.SMTP_PORT?.trim() || (isGmail ? "465" : "587"));
  const secure = port === 465;

  if (!host) {
    throw new Error("SMTP_HOST wajib diisi jika tidak memakai Gmail.");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

export async function sendLicenseWelcomeEmail(opts: {
  toEmail: string;
  customerName?: string;
  orderRef: string;
  licenseCode: string;
  setupUrl: string;
  appUrl: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    return { ok: false, error: "SMTP_USER atau SMTP_PASS belum diatur." };
  }

  const user = process.env.SMTP_USER!.trim();
  const from = process.env.SMTP_FROM?.trim() || `NikahKit Wedding Planner <${user}>`;
  const logoUrl = process.env.EMAIL_LOGO_URL?.trim() || DEFAULT_EMAIL_LOGO;
  const greetingName = opts.customerName?.trim()
    ? `Halo, ${escapeHtml(opts.customerName.trim())}!`
    : "Halo!";

  const safeOrderRef = escapeHtml(opts.orderRef);
  const safeCode = escapeHtml(opts.licenseCode);
  const safeSetupUrl = escapeHtml(opts.setupUrl);
  const safeAppUrl = escapeHtml(opts.appUrl);

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Akses & Kode Lisensi NikahKit</title>
</head>
<body style="margin:0;padding:0;background-color:#F2F4F3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#20342F;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F2F4F3;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;">
          <tr>
            <td align="center" style="padding:0 0 20px 0;">
              <div style="display:inline-block;background-color:#FFFFFF;border:1px solid #E6E1D8;border-radius:16px;padding:10px 18px;">
                <img
                  src="${escapeHtml(logoUrl)}"
                  alt="NikahKit Wedding Planner"
                  width="92"
                  style="display:block;width:92px;height:auto;border:0;"
                />
              </div>
            </td>
          </tr>

          <tr>
            <td style="background-color:#FFFFFF;border:1px solid #E6E1D8;border-radius:16px;padding:32px 28px;">
              <h1 style="margin:0 0 14px 0;font-size:20px;line-height:1.35;font-weight:700;color:#20342F;">
                ${greetingName}
              </h1>

              <p style="margin:0 0 18px 0;font-size:15px;line-height:1.65;color:#465B55;">
                Terima kasih telah membeli <strong>NikahKit Wedding Planner</strong> (Ref: <strong>${safeOrderRef}</strong>). Akun Anda sudah siap digunakan.
              </p>

              <!-- Kotak Kode Lisensi -->
              <div style="background-color:#FAF8F4;border:1px solid #E6E1D8;border-radius:12px;padding:16px;margin:0 0 22px 0;text-align:center;">
                <div style="font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#5B6D68;margin-bottom:6px;">
                  Kode Lisensi Anda (Sekali Pakai)
                </div>
                <div style="font-family:'Courier New',Courier,monospace;font-size:20px;font-weight:700;letter-spacing:0.08em;color:#20342F;">
                  ${safeCode}
                </div>
                <div style="font-size:12px;color:#5B6D68;margin-top:6px;">
                  Satu akun dapat digunakan berdua bersama pasangan (maks. 2 perangkat aktif).
                </div>
              </div>

              <p style="margin:0 0 20px 0;font-size:14px;line-height:1.65;color:#465B55;">
                Klik tombol di bawah ini untuk menetapkan kata sandi pribadi Anda, lalu masukkan kode lisensi di atas untuk mulai merencanakan pernikahan:
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center">
                    <a
                      href="${safeSetupUrl}"
                      target="_blank"
                      style="display:inline-block;background-color:#20342F;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:13px 26px;border-radius:10px;"
                    >
                      Tetapkan Kata Sandi &amp; Masuk
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 18px 0;font-size:13px;line-height:1.65;color:#5B6D68;">
                Simpan kode lisensi dan jangan bagikan ke pihak lain di luar pasangan Anda. Jika butuh bantuan, balas email ini atau kunjungi <a href="${safeAppUrl}" style="color:#355E52;">${safeAppUrl}</a>.
              </p>

              <p style="margin:0;font-size:14px;line-height:1.65;color:#465B55;">
                Salam hangat,<br />
                <strong>Tim NikahKit</strong>
              </p>

              <hr style="border:none;border-top:1px solid #E6E1D8;margin:24px 0 18px 0;" />

              <p style="margin:0;font-size:12px;line-height:1.65;color:#5B6D68;word-break:break-all;">
                Jika tombol &ldquo;Tetapkan Kata Sandi &amp; Masuk&rdquo; di atas tidak berfungsi, salin dan tempel tautan berikut ke browser Anda:<br />
                <a href="${safeSetupUrl}" target="_blank" style="color:#355E52;text-decoration:underline;">
                  ${safeSetupUrl}
                </a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    opts.customerName?.trim() ? `Halo, ${opts.customerName.trim()}!` : "Halo!",
    "",
    `Terima kasih telah membeli NikahKit Wedding Planner (Ref: ${opts.orderRef}).`,
    `Kode Lisensi Anda: ${opts.licenseCode}`,
    "",
    "Langkah aktivasi:",
    `1. Buka tautan berikut untuk membuat kata sandi Anda: ${opts.setupUrl}`,
    `2. Masuk di ${opts.appUrl} lalu masukkan kode lisensi di atas.`,
    "",
    "Salam hangat,",
    "Tim NikahKit",
  ].join("\n");

  try {
    const transporter = createSmtpTransport();
    await transporter.sendMail({
      from,
      to: opts.toEmail,
      subject: "Akses & Kode Lisensi NikahKit Wedding Planner Anda",
      text,
      html,
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengirim email SMTP.",
    };
  }
}
