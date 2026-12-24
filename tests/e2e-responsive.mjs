import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE_URL = process.env.TEST_URL || "http://localhost:3005";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || "";

const VIEWPORTS = [
  { name: "Mobile-360", width: 360, height: 800 },
  { name: "Mobile-390", width: 390, height: 844 },
  { name: "Tablet-768", width: 768, height: 1024 },
  { name: "Desktop-1280", width: 1280, height: 800 },
];

async function assertNoHorizontalOverflow(page, label) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    scrollWidth <= innerWidth,
    `Horizontal overflow pada ${label}: scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`
  );
  return { scrollWidth, innerWidth };
}

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const report = [];

  try {
    // 1. Uji responsivitas seluruh 4 viewport pada Layar Masuk & Beranda
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await page.goto(BASE_URL, { waitUntil: "networkidle" });
      const loginMetrics = await assertNoHorizontalOverflow(page, `${vp.name} Masuk`);

      // Pastikan tidak ada Lynk.id dan ada Bantuan kode lisensi
      const bodyTextLogin = await page.textContent("body");
      assert.ok(!bodyTextLogin.includes("Lynk.id"), "Teks Lynk.id tidak boleh muncul");
      assert.ok(bodyTextLogin.includes("Bantuan kode lisensi"), "Harus ada Bantuan kode lisensi");

      // Cek Bantuan Kode Lisensi menampilkan email christoporuschandra72@gmail.com
      await page.locator("button:has-text('Bantuan kode lisensi'):visible").first().click();
      await page.locator("text=christoporuschandra72@gmail.com").waitFor();
      await page.getByRole("button", { name: /Kembali ke Masuk/i }).click();

      // Masuk ke sesi demo
      await page.locator("button:has-text('Coba Sesi Demo'):visible").first().click();
      await page.getByRole("heading", { name: "Rani & Dimas" }).waitFor();
      const berandaMetrics = await assertNoHorizontalOverflow(page, `${vp.name} Beranda`);

      // Di desktop 1280px, sidebar navigasi harus terlihat
      if (vp.width >= 1024) {
        const sidebarVisible = await page.locator("aside[aria-label='Navigasi utama desktop']").isVisible();
        assert.ok(sidebarVisible, "Sidebar desktop harus terlihat pada 1280px");
      }

      if (SCREENSHOT_DIR) {
        await page.screenshot({ path: `${SCREENSHOT_DIR}/${vp.name}-beranda.png` });
      }
      assert.equal(pageErrors.length, 0, `Page errors pada ${vp.name}: ${pageErrors.join("; ")}`);

      report.push(`${vp.name}: Masuk (${loginMetrics.scrollWidth}/${loginMetrics.innerWidth}), Beranda (${berandaMetrics.scrollWidth}/${berandaMetrics.innerWidth})`);
      await ctx.close();
    }

    // 2. Uji alur fitur interaktif end-to-end pada 390x844
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const flowErrors = [];
    page.on("pageerror", (err) => flowErrors.push(err.message));
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.locator("button:has-text('Coba Sesi Demo'):visible").first().click();
    await page.getByRole("heading", { name: "Rani & Dimas" }).waitFor();

    // Uji personalisasi kartu pengantin (Atur warna)
    await page.getByRole("button", { name: "Ubah warna dan nama pengantin" }).click();
    await page.getByRole("button", { name: /Mawar Blush/i }).click();
    await page.getByRole("button", { name: "Simpan tampilan" }).click();

    // Uji Persiapan: centang 1 tugas 18 -> 19 -> batal -> 18 & cek Rundown
    await page.locator("nav[aria-label='Navigasi utama ponsel']").getByRole("button", { name: "Persiapan" }).click();
    await page.waitForSelector("text=18 dari 30 selesai");
    await page.getByRole("button", { name: /Cek dekorasi/i }).first().click();
    await page.waitForSelector("text=19 dari 30 selesai");
    await page.locator("nav[aria-label='Navigasi utama ponsel']").getByRole("button", { name: "Beranda" }).click();
    await page.waitForSelector("text=63%");
    await page.locator("nav[aria-label='Navigasi utama ponsel']").getByRole("button", { name: "Persiapan" }).click();
    await page.getByRole("button", { name: /Cek dekorasi/i }).first().click();
    await page.waitForSelector("text=18 dari 30 selesai");

    // Rundown keeping Persiapan active
    await page.getByRole("tab", { name: "Rundown" }).click();
    const persiapanCurrent = await page
      .locator("nav[aria-label='Navigasi utama ponsel']")
      .getByRole("button", { name: "Persiapan" })
      .getAttribute("aria-current");
    assert.equal(persiapanCurrent, "page");

    // Uji Keuangan: Recharts SVG + Plan A/B mempertahankan DP Rp5.000.000
    await page.locator("nav[aria-label='Navigasi utama ponsel']").getByRole("button", { name: "Keuangan" }).click();
    await page.waitForSelector("text=Rp5.000.000");
    await assertNoHorizontalOverflow(page, "Keuangan-390");
    await page.getByRole("button", { name: /Plan B/i }).click();
    await page.waitForSelector("text=Rp5.000.000");
    await page.getByRole("button", { name: /Plan A/i }).click();

    // Uji Tamu: 120 undangan, 215 orang, search Arif disabled WA, reset search, WA preview Ayu Putri
    await page.locator("nav[aria-label='Navigasi utama ponsel']").getByRole("button", { name: "Tamu" }).click();
    await page.waitForSelector("text=120");
    await page.waitForSelector("text=215");
    await page.getByRole("searchbox", { name: "Cari tamu" }).fill("Arif");
    const arifWaDisabled = await page
      .getByRole("button", { name: /WhatsApp nonaktif untuk Arif Wijaya/i })
      .isDisabled();
    assert.ok(arifWaDisabled, "Tombol WA untuk tamu tanpa nomor harus nonaktif");
    await page.getByRole("button", { name: "Reset pencarian tamu" }).click();
    await page.getByRole("button", { name: /Draf WhatsApp untuk Ayu Putri/i }).click();
    await page.waitForSelector("text=Pratinjau Draf WhatsApp");
    await page.getByRole("button", { name: "Tutup Pratinjau Draf WhatsApp" }).click();

    // Uji Lainnya: Vendor saya & Moodboard
    await page.locator("nav[aria-label='Navigasi utama ponsel']").getByRole("button", { name: "Lainnya" }).click();
    await page.getByRole("button", { name: /Vendor saya/i }).click();
    await page.waitForSelector("text=Taman Aruna");
    await page.getByRole("button", { name: "Kembali ke menu Lainnya" }).click();
    await page.getByRole("button", { name: /Moodboard/i }).click();
    await page.waitForSelector("text=4 dari 30 gambar");
    await page.getByRole("button", { name: "Kembali ke menu Lainnya" }).click();

    // Uji halaman /admin dapat dibuka tanpa crash
    await page.goto(`${BASE_URL}/admin`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: /Admin Nikah Kit|Masuk Admin/i }).waitFor();
    assert.equal(flowErrors.length, 0, `Flow page errors: ${flowErrors.join("; ")}`);

    await ctx.close();
    console.log("E2E_BROWSER_ALL_PASSED");
    console.log(report.join("\n"));
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
