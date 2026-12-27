import crypto from "node:crypto";

export interface ParsedLynkOrder {
  event: string;
  isPaymentSuccess: boolean;
  refId: string;
  messageId: string;
  grandTotal: string | number | null;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  itemTitles: string[];
}

function safeTimingEqualHex(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (!normA || normA.length !== normB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(normA, "utf8"), Buffer.from(normB, "utf8"));
}

export function parseLynkWebhookPayload(raw: unknown): ParsedLynkOrder {
  const root = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const data = (root.data && typeof root.data === "object" ? root.data : {}) as Record<string, unknown>;
  const msgData = (
    data.message_data && typeof data.message_data === "object" ? data.message_data : data
  ) as Record<string, unknown>;

  const customer = (
    (msgData.customerInfo && typeof msgData.customerInfo === "object"
      ? msgData.customerInfo
      : msgData.customer && typeof msgData.customer === "object"
      ? msgData.customer
      : {})
  ) as Record<string, unknown>;

  const totals = (
    msgData.totals && typeof msgData.totals === "object" ? msgData.totals : {}
  ) as Record<string, unknown>;

  const itemsRaw = Array.isArray(msgData.items) ? msgData.items : [];
  const itemTitles = itemsRaw
    .map((item) =>
      item && typeof item === "object" && "title" in item
        ? String((item as Record<string, unknown>).title ?? "").trim()
        : ""
    )
    .filter(Boolean);

  const event = String(root.event ?? "").trim().toLowerCase();
  const messageAction = String(data.message_action ?? "").trim().toUpperCase();
  const isSuccessAction =
    !messageAction || messageAction === "SUCCESS" || messageAction === "PAID";
  const isPaymentEvent =
    event === "payment.received" ||
    event === "payment.success" ||
    event === "payment.paid" ||
    event === "order.paid" ||
    event === "order.completed";
  const isPaymentSuccess = isPaymentEvent && isSuccessAction;

  const refId = String(msgData.refId ?? data.refId ?? "").trim();
  const messageId = String(data.message_id ?? msgData.message_id ?? root.message_id ?? "").trim();
  const grandTotalRaw = totals.grandTotal ?? totals.totalPrice ?? null;
  const grandTotal =
    typeof grandTotalRaw === "number" || typeof grandTotalRaw === "string"
      ? grandTotalRaw
      : null;

  return {
    event,
    isPaymentSuccess,
    refId,
    messageId,
    grandTotal,
    customerEmail: String(customer.email ?? "").trim().toLowerCase(),
    customerName: String(customer.name ?? "").trim(),
    customerPhone: String(customer.phone ?? "").trim(),
    itemTitles,
  };
}

/**
 * Validasi signature X-Lynk-Signature dari Lynk.id dengan perbandingan constant-time.
 * Mendukung:
 * 1. SHA256(grandTotal + refId + message_id + merchantKey) (Webhook Produk Digital Lynk.id)
 * 2. HMAC-SHA256(rawBody, merchantKey) (Webhook standar Lynk)
 */
export function verifyLynkSignature(params: {
  rawBody: string;
  signatureHeader: string | null;
  merchantKey: string;
  parsed: ParsedLynkOrder;
}): boolean {
  const sig = (params.signatureHeader ?? "").trim();
  const key = params.merchantKey.trim();
  if (!sig || !key) return false;

  // Metode 1: HMAC-SHA256 raw body
  const hmacHex = crypto
    .createHmac("sha256", key)
    .update(params.rawBody, "utf8")
    .digest("hex");
  if (safeTimingEqualHex(sig, hmacHex)) return true;

  // Metode 2 & 3: SHA256 atau HMAC-SHA256 dari grandTotal + refId + message_id + merchantKey
  if (params.parsed.grandTotal !== null && params.parsed.refId && params.parsed.messageId) {
    const concatenated = `${params.parsed.grandTotal}${params.parsed.refId}${params.parsed.messageId}${key}`;
    const shaHex = crypto.createHash("sha256").update(concatenated, "utf8").digest("hex");
    if (safeTimingEqualHex(sig, shaHex)) return true;

    const hmacConcatHex = crypto
      .createHmac("sha256", key)
      .update(concatenated, "utf8")
      .digest("hex");
    if (safeTimingEqualHex(sig, hmacConcatHex)) return true;
  }

  return false;
}

export function matchesProductFilter(itemTitles: string[], filterConfig?: string): boolean {
  const raw = (filterConfig ?? "").trim();
  if (!raw) return true;
  const keywords = raw
    .split(",")
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  if (keywords.length === 0) return true;
  if (itemTitles.length === 0) return false;
  return itemTitles.some((title) => {
    const lower = title.toLowerCase();
    return keywords.some((kw) => lower.includes(kw));
  });
}
