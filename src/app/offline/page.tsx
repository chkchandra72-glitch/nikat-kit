import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="min-h-screen bg-[#FAF8F4] text-[#20342F] flex items-center justify-center p-6">
      <div className="max-w-sm w-full bg-white border border-[#E6E1D8] rounded-2xl p-6 text-center space-y-3">
        <h1 className="font-serif-display text-2xl font-semibold">Kamu Sedang Offline</h1>
        <p className="text-sm text-[#5B6D68] leading-relaxed">
          Nikah Kit membutuhkan koneksi internet untuk memuat dan menyimpan data pernikahanmu secara aman.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center w-full h-11 rounded-xl bg-[#355E52] text-white text-sm font-semibold"
        >
          Coba Muat Ulang
        </Link>
      </div>
    </main>
  );
}
