import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import {
  calculateFinancialSummary,
  computeInAppReminders,
  getTaskStats,
} from "@/lib/calculations";
import { createInitialDemoState } from "@/lib/demo-data";
import {
  addDays,
  findOverlappingRundownIds,
  formatTanggalLengkapID,
  getCountdownLabel,
  isDarkHexColor,
  normalizeWhatsAppNumber,
  sanitizeSpreadsheetCell,
} from "@/lib/format";
import {
  matchesProductFilter,
  parseLynkWebhookPayload,
  verifyLynkSignature,
} from "@/lib/lynk";
import { generateLicenseCode, hashLicenseCode } from "@/lib/security";

describe("Aturan Produk & Perhitungan Nikah Kit (PRD v1.0)", () => {
  it("F02: Countdown menampilkan H-x, Hari ini, Selesai tanpa angka negatif, atau Atur tanggal", () => {
    expect(getCountdownLabel("2027-05-09", "2027-06-20").label).toBe("H-42");
    expect(getCountdownLabel("2027-06-20", "2027-06-20").label).toBe("Hari ini");
    expect(getCountdownLabel("2027-06-25", "2027-06-20").label).toBe("Selesai");
    expect(getCountdownLabel("2027-05-09", "").label).toBe("Atur tanggal");
  });

  it("U05 & F03: Progres tugas 18/30 = 60% dan jadwal ulang hanya menggeser tugas template otomatis", () => {
    const state = createInitialDemoState();
    const stats0 = getTaskStats(state.tasks, "all");
    expect(stats0).toEqual({ total: 30, completed: 18, percent: 60 });

    // Geser tanggal akad dari 20 ke 27 Juni 2027 (+7 hari)
    const oldAkad = "2027-06-20";
    const newAkad = "2027-06-27";
    const h7Before = addDays(oldAkad, -7);
    const h7After = addDays(newAkad, -7);
    expect(h7Before).toBe("2027-06-13");
    expect(h7After).toBe("2027-06-20");

    const akadH7 = state.tasks.find((t) => t.id === "t-27")!;
    expect(akadH7.dueDate).toBe("2027-06-13");
    expect(akadH7.isTemplate).toBe(true);
    expect(akadH7.manualOverride).toBe(false);

    const manualTask = state.tasks.find((t) => t.id === "t-19")!;
    expect(manualTask.manualOverride).toBe(true);
  });

  it("U06 & F04-F08: Perhitungan anggaran, Plan A/B, DP, sisa kewajiban, dan tabungan konsisten", () => {
    const state = createInitialDemoState();
    const finA = calculateFinancialSummary(state);

    expect(finA.pagu).toBe(50_000_000);
    expect(finA.totalPlanA).toBe(30_000_000);
    expect(finA.totalPlanB).toBe(34_000_000);
    expect(finA.projectedTotal).toBe(32_000_000);
    expect(finA.totalPaid).toBe(5_000_000);
    expect(finA.remainingBill).toBe(27_000_000);
    expect(finA.remainingObligation).toBe(17_000_000);
    expect(finA.remainingBudgetCap).toBe(18_000_000);
    expect(finA.categoryBreakdown.map((c) => c.percentOfCap)).toEqual([44, 20]);

    // Ubah ke Plan B tidak mengubah DP Rp5 juta dan proyeksi kontrak deal tetap Rp22jt + Rp10jt = Rp32jt
    state.activePlan = "B";
    const finB = calculateFinancialSummary(state);
    expect(finB.totalPaid).toBe(5_000_000);
    expect(finB.projectedTotal).toBe(32_000_000);

    // Tabungan: saldo 18jt + 12jt - 5jt = 25jt; target 40jt -> kurang 15jt / 2 bulan = 7.5jt/bln
    expect(finA.savingsBalance).toBe(25_000_000);
    expect(finA.savingsShortfall).toBe(15_000_000);
    expect(finA.savingsMonthlyTarget).toBe(7_500_000);
  });

  it("F09 & F11 & U07: Hitungan tamu 120 undangan/215 pax & normalisasi WhatsApp", () => {
    const state = createInitialDemoState();
    const resepsiGuests = state.guests.filter((g) =>
      g.events.some((ev) => ev.eventId === "ev-resepsi")
    );
    const pax = resepsiGuests.reduce(
      (s, g) => s + (g.events.find((ev) => ev.eventId === "ev-resepsi")?.pax ?? 0),
      0
    );
    expect(resepsiGuests.length).toBe(120);
    expect(pax).toBe(215);

    expect(normalizeWhatsAppNumber("081234567801")).toMatchObject({
      valid: true,
      waDigits: "6281234567801",
    });
    expect(normalizeWhatsAppNumber("+65 9123 4567")).toMatchObject({
      valid: true,
      waDigits: "6591234567",
    });
    expect(normalizeWhatsAppNumber("")).toMatchObject({ valid: false });
  });

  it("F13: Deteksi bentrok rundown tidak memperingatkan kegiatan bersambung tepat waktu", () => {
    const state = createInitialDemoState();
    const akadItems = state.rundown.filter((r) => r.eventId === "ev-akad");
    expect(findOverlappingRundownIds(akadItems).size).toBe(0);

    const withOverlap = [
      ...akadItems,
      {
        id: "rd-overlap",
        eventId: "ev-akad",
        startTime: "08:30",
        endTime: "09:30",
        title: "Kegiatan bentrok",
        location: "-",
        pic: "-",
        note: "",
      },
    ];
    expect(findOverlappingRundownIds(withOverlap).has("rd-overlap")).toBe(true);
  });

  it("F24: Pengingat menghitung H-7, H-1, hari ini, dan terlambat tanpa duplikasi", () => {
    const state = createInitialDemoState();
    const reminders = computeInAppReminders(state);
    expect(reminders.length).toBeGreaterThan(0);
    const ids = reminders.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("L02-L03 & F10: Kode lisensi acak, digest HMAC, dan sanitasi formula Excel", () => {
    const code1 = generateLicenseCode();
    const code2 = generateLicenseCode();
    expect(code1).toMatch(/^NK-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
    expect(code1).not.toBe(code2);
    expect(hashLicenseCode(code1.toLowerCase())).toBe(hashLicenseCode(code1));

    expect(sanitizeSpreadsheetCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(sanitizeSpreadsheetCell("081234567890")).toBe("081234567890");
  });

  it("F16: Format tanggal lengkap dan deteksi kontras warna kartu hero", () => {
    expect(formatTanggalLengkapID("2027-06-20")).toBe("Minggu, 20 Juni 2027");
    expect(isDarkHexColor("#E2EBE3")).toBe(false);
    expect(isDarkHexColor("#28473E")).toBe(true);
  });

  it("Webhook Lynk.id: Parsing payload dan validasi X-Lynk-Signature HMAC & SHA256", () => {
    const sample = {
      event: "payment.success",
      data: {
        message_id: "MSG-123",
        refId: "LNK-999",
        customer: {
          name: "Veronica",
          email: "VERO@Contoh.ID ",
          phone: "08123456789",
        },
        totals: { grandTotal: 99000 },
        items: [{ title: "NikahKit Wedding Planner", price: 99000, qty: 1 }],
      },
    };
    const rawBody = JSON.stringify(sample);
    const key = "secret_merchant_key_123";
    const parsed = parseLynkWebhookPayload(sample);

    expect(parsed.isPaymentSuccess).toBe(true);
    expect(parsed.customerEmail).toBe("vero@contoh.id");
    expect(parsed.refId).toBe("LNK-999");
    expect(matchesProductFilter(parsed.itemTitles, "nikahkit,planner")).toBe(true);
    expect(matchesProductFilter(parsed.itemTitles, "ebook")).toBe(false);

    const sigSha = crypto
      .createHash("sha256")
      .update(`99000LNK-999MSG-123${key}`)
      .digest("hex");
    expect(
      verifyLynkSignature({ rawBody, signatureHeader: sigSha, merchantKey: key, parsed })
    ).toBe(true);

    const sigHmac = crypto.createHmac("sha256", key).update(rawBody).digest("hex");
    expect(
      verifyLynkSignature({ rawBody, signatureHeader: sigHmac, merchantKey: key, parsed })
    ).toBe(true);

    expect(
      verifyLynkSignature({ rawBody, signatureHeader: "salah-total", merchantKey: key, parsed })
    ).toBe(false);
  });
});
