import { addDays } from "./format";
import { GuestItem, TaskItem, WeddingState } from "./types";

export const PRD_TASK_TEMPLATES: { key: string; offsetDays: number; title: string; category: string }[] = [
  { key: "tpl-365", offsetDays: -365, title: "Susun anggaran awal", category: "Keuangan" },
  { key: "tpl-300", offsetDays: -300, title: "Perkirakan jumlah tamu", category: "Tamu" },
  { key: "tpl-270", offsetDays: -270, title: "Survei tempat acara", category: "Venue" },
  { key: "tpl-240", offsetDays: -240, title: "Bandingkan penawaran vendor", category: "Vendor" },
  { key: "tpl-180", offsetDays: -180, title: "Pilih busana pengantin", category: "Busana" },
  { key: "tpl-120", offsetDays: -120, title: "Cek dokumen administrasi", category: "Dokumen" },
  { key: "tpl-90", offsetDays: -90, title: "Rapikan daftar tamu", category: "Tamu" },
  { key: "tpl-60", offsetDays: -60, title: "Siapkan seserahan", category: "Seserahan" },
  { key: "tpl-30", offsetDays: -30, title: "Hubungi tamu prioritas", category: "Tamu" },
  { key: "tpl-14", offsetDays: -14, title: "Konfirmasi ulang vendor", category: "Vendor" },
  { key: "tpl-7", offsetDays: -7, title: "Periksa rundown final", category: "Rundown" },
  { key: "tpl-1", offsetDays: -1, title: "Cek perlengkapan hari-H", category: "Logistik" },
];

function buildInitialTasks(akadDate: string, resepsiDate: string): TaskItem[] {
  // Total 30 tugas: 18 selesai (60%) dan 12 belum selesai agar cocok tepat dengan mockup & skill nikah-prototipe
  const completedList: { id: string; title: string; cat: string; ev: string; offset: number | null; manual?: boolean }[] = [
    { id: "t-01", title: "Susun anggaran awal", cat: "Keuangan", ev: "ev-akad", offset: -365 },
    { id: "t-02", title: "Perkirakan jumlah tamu", cat: "Tamu", ev: "ev-resepsi", offset: -300 },
    { id: "t-03", title: "Survei tempat acara", cat: "Venue", ev: "ev-akad", offset: -270 },
    { id: "t-04", title: "Pilih venue Taman Aruna", cat: "Venue", ev: "ev-akad", offset: -250 },
    { id: "t-05", title: "Bandingkan penawaran vendor", cat: "Vendor", ev: "ev-akad", offset: -240 },
    { id: "t-06", title: "Pesan katering Saji Rasa", cat: "Vendor", ev: "ev-resepsi", offset: -210 },
    { id: "t-07", title: "Pilih busana akad & resepsi", cat: "Busana", ev: "ev-akad", offset: -180 },
    { id: "t-08", title: "Tentukan konsep dekorasi ivory", cat: "Dekorasi", ev: "ev-resepsi", offset: -165 },
    { id: "t-09", title: "Booking dokumentasi foto", cat: "Vendor", ev: "ev-akad", offset: -150 },
    { id: "t-10", title: "Cek dokumen KUA awal", cat: "Dokumen", ev: "ev-akad", offset: -120 },
    { id: "t-11", title: "Ambil surat pengantar RT/RW", cat: "Dokumen", ev: "ev-akad", offset: -105 },
    { id: "t-12", title: "Rapikan daftar tamu keluarga", cat: "Tamu", ev: "ev-resepsi", offset: -90 },
    { id: "t-13", title: "Pilih cincin pernikahan", cat: "Seserahan", ev: "ev-akad", offset: -80 },
    { id: "t-14", title: "Siapkan kotak seserahan", cat: "Seserahan", ev: "ev-akad", offset: -60 },
    { id: "t-15", title: "Pesan suvenir tamu", cat: "Logistik", ev: "ev-resepsi", offset: -55 },
    { id: "t-16", title: "Cetak undangan fisik keluarga", cat: "Tamu", ev: "ev-resepsi", offset: -50 },
    { id: "t-17", title: "Diskusi susunan panitia keluarga", cat: "Rundown", ev: "ev-akad", offset: -48 },
    { id: "t-18", title: "Bayar DP katering Saji Rasa", cat: "Keuangan", ev: "ev-resepsi", offset: -45 },
  ];

  const pendingList: { id: string; title: string; cat: string; ev: string; offset: number | null; dueOverride?: string; manual?: boolean }[] = [
    { id: "t-19", title: "Cek dekorasi & layout pelaminan", cat: "Dekorasi", ev: "ev-akad", offset: null, dueOverride: "2027-05-12", manual: true },
    { id: "t-20", title: "Konfirmasi tamu prioritas", cat: "Tamu", ev: "ev-resepsi", offset: -30 },
    { id: "t-21", title: "Finalisasi menu & porsi katering", cat: "Vendor", ev: "ev-resepsi", offset: null, dueOverride: "2027-05-16", manual: true },
    { id: "t-22", title: "Fitting akhir kebaya & beskap", cat: "Busana", ev: "ev-akad", offset: -21 },
    { id: "t-23", title: "Lengkapi berkas pendaftaran KUA", cat: "Dokumen", ev: "ev-akad", offset: -20 },
    { id: "t-24", title: "Hubungi tamu luar kota", cat: "Tamu", ev: "ev-resepsi", offset: -18 },
    { id: "t-25", title: "Konfirmasi vendor & jam loading", cat: "Vendor", ev: "ev-akad", offset: -14 },
    { id: "t-26", title: "Technical meeting keluarga", cat: "Rundown", ev: "ev-resepsi", offset: -10 },
    { id: "t-27", title: "Periksa rundown akad final", cat: "Rundown", ev: "ev-akad", offset: -7 },
    { id: "t-28", title: "Siapkan uang tunai penghulu & MC", cat: "Keuangan", ev: "ev-akad", offset: -3 },
    { id: "t-29", title: "Cek perlengkapan seserahan & mahar", cat: "Logistik", ev: "ev-akad", offset: -1 },
    { id: "t-30", title: "Serah terima kunci kamar rias", cat: "Logistik", ev: "ev-resepsi", offset: -1 },
  ];

  const mapTask = (
    item: { id: string; title: string; cat: string; ev: string; offset: number | null; dueOverride?: string; manual?: boolean },
    completed: boolean
  ): TaskItem => {
    const baseDate = item.ev === "ev-akad" ? akadDate : resepsiDate;
    const dueDate = item.dueOverride ?? (item.offset !== null ? addDays(baseDate, item.offset) : "");
    return {
      id: item.id,
      title: item.title,
      category: item.cat,
      party: item.cat === "Dokumen" ? "Bersama" : item.cat === "Busana" ? "Wanita" : "Bersama",
      eventId: item.ev,
      offsetDays: item.offset,
      dueDate,
      manualOverride: Boolean(item.manual),
      needsReview: false,
      completed,
      note: "",
      isTemplate: item.offset !== null && !item.manual,
    };
  };

  return [
    ...completedList.map((t) => mapTask(t, true)),
    ...pendingList.map((t) => mapTask(t, false)),
  ];
}

function buildInitialGuests(): GuestItem[] {
  // 120 undangan resepsi dengan total tepat 215 orang (pax)
  const featured: GuestItem[] = [
    {
      id: "g-001",
      name: "Ayu Putri",
      group: "Sahabat Kampus",
      phone: "081234567801",
      note: "Meja sahabat",
      events: [
        { eventId: "ev-akad", pax: 2 },
        { eventId: "ev-resepsi", pax: 2 },
      ],
    },
    {
      id: "g-002",
      name: "Budi Santoso",
      group: "Keluarga Besar",
      phone: "081398765402",
      note: "Keluarga dari Semarang",
      events: [
        { eventId: "ev-akad", pax: 4 },
        { eventId: "ev-resepsi", pax: 4 },
      ],
    },
    {
      id: "g-003",
      name: "Dewi Laras",
      group: "Rekan Kerja",
      phone: "085611223303",
      note: "Tim produk",
      events: [{ eventId: "ev-resepsi", pax: 2 }],
    },
    {
      id: "g-004",
      name: "Arif Wijaya",
      group: "Tetangga",
      phone: "", // Sengaja kosong untuk menguji penonaktifan aksi WhatsApp (U07 / nikah-prototipe)
      note: "Nomor belum tercatat, undangan fisik",
      events: [
        { eventId: "ev-akad", pax: 2 },
        { eventId: "ev-resepsi", pax: 2 },
      ],
    },
    {
      id: "g-005",
      name: "Sari Utami",
      group: "Sahabat SMA",
      phone: "+62 817-2233-4405",
      note: "Alergi udang",
      events: [{ eventId: "ev-resepsi", pax: 1 }],
    },
  ];

  // Featured total resepsi: 5 undangan, 11 orang (2 + 4 + 2 + 2 + 1 = 11).
  // Sisa untuk mencapai tepat 120 undangan & 215 orang: 115 undangan, 204 orang.
  // 89 undangan x 2 orang = 178 orang; 26 undangan x 1 orang = 26 orang. (89+26=115, 178+26=204).
  const firstNames = [
    "Hendra", "Nadia", "Rizky", "Putri", "Fajar", "Intan", "Bagas", "Lestari", "Dimas", "Citra",
    "Yusuf", "Aulia", "Galih", "Ratna", "Bayu", "Mega", "Taufik", "Dinda", "Ilham", "Sinta",
  ];
  const lastNames = [
    "Pratama", "Kusuma", "Wibowo", "Maharani", "Nugroho", "Permata", "Hidayat", "Anggraini", "Saputra", "Rahayu",
  ];
  const groups = ["Keluarga Besar", "Rekan Kerja", "Sahabat Kampus", "Tetangga", "Komunitas"];

  const generated: GuestItem[] = [];
  for (let i = 0; i < 115; i++) {
    const fn = firstNames[i % firstNames.length];
    const ln = lastNames[Math.floor(i / firstNames.length) % lastNames.length];
    const idx = i + 6;
    const pax = i < 89 ? 2 : 1;
    const hasPhone = i % 15 !== 0; // Beberapa tamu tanpa nomor untuk variasi realistis
    generated.push({
      id: `g-${String(idx).padStart(3, "0")}`,
      name: `${fn} ${ln} ${idx}`,
      group: groups[i % groups.length],
      phone: hasPhone ? `0812${String(10000000 + idx)}` : "",
      note: "",
      events: [
        ...(i < 15 ? [{ eventId: "ev-akad", pax }] : []),
        { eventId: "ev-resepsi", pax },
      ],
    });
  }

  return [...featured, ...generated];
}

export function createInitialDemoState(): WeddingState {
  const akadDate = "2027-06-20";
  const resepsiDate = "2027-06-20";

  return {
    coupleName: "Rani & Dimas",
    email: "rani.dimas@contoh.id",
    licenseStatus: "active",
    licenseClaimed: true,
    onboardingCompleted: true,
    theme: "ivory-sage",
    heroBgColor: "#E2EBE3",
    heroMotif: "leaf",
    activePlan: "A",
    budgetCap: 50_000_000,
    targetGuestCount: 220,
    savingsTarget: 40_000_000,
    savingsTargetDate: "2027-06-01",
    primaryEventId: "ev-akad",
    waTemplate:
      "Halo {nama}, dengan penuh syukur kami mengundangmu ke acara {acara} pernikahan Rani & Dimas pada {tanggal} di {tempat}. Kehadiran dan doa restumu sangat berarti bagi kami.",
    simulatedToday: "2027-05-09", // H-42 menuju 20 Juni 2027
    events: [
      {
        id: "ev-akad",
        name: "Akad nikah",
        date: akadDate,
        time: "09:00",
        timezone: "WIB",
        location: "Pendopo Taman Aruna, Sleman",
      },
      {
        id: "ev-resepsi",
        name: "Resepsi",
        date: resepsiDate,
        time: "11:30",
        timezone: "WIB",
        location: "Taman Aruna, Sleman",
      },
    ],
    tasks: buildInitialTasks(akadDate, resepsiDate),
    documents: [
      {
        id: "doc-1",
        title: "Surat pengantar N1–N4 dari kelurahan",
        eventId: "ev-akad",
        party: "Bersama",
        status: "Selesai",
        dueDate: "2027-05-05",
        note: "Sudah difotokopi 2 rangkap (tanpa unggah KTP)",
      },
      {
        id: "doc-2",
        title: "Formulir pendaftaran pencatatan KUA",
        eventId: "ev-akad",
        party: "Bersama",
        status: "Proses",
        dueDate: "2027-05-15",
        note: "Menunggu jadwal bimbingan pranikah",
      },
      {
        id: "doc-3",
        title: "Bukti pelunasan sewa pendopo",
        eventId: "ev-resepsi",
        party: "Bersama",
        status: "Belum",
        dueDate: "2027-06-05",
        note: "Dibawa saat technical meeting",
      },
    ],
    rundown: [
      {
        id: "rd-1",
        eventId: "ev-akad",
        startTime: "07:00",
        endTime: "08:00",
        title: "Persiapan & rias keluarga",
        location: "Ruang Rias Pendopo",
        pic: "Ibu Sari & Tim MUA",
        note: "Pastikan kotak seserahan sudah tertata",
      },
      {
        id: "rd-2",
        eventId: "ev-akad",
        startTime: "08:00",
        endTime: "09:00",
        title: "Kedatangan tamu & keluarga inti",
        location: "Teras Joglo Utama",
        pic: "Mas Bagas",
        note: "Bagikan buku panduan singkat akad",
      },
      {
        id: "rd-3",
        eventId: "ev-akad",
        startTime: "09:00",
        endTime: "10:00",
        title: "Akad nikah & ijab kabul",
        location: "Pendopo Taman Aruna",
        pic: "Penghulu & Pak Hendra",
        note: "Cincin & mahar siap di meja akad",
      },
      {
        id: "rd-4",
        eventId: "ev-akad",
        startTime: "10:00",
        endTime: "11:00",
        title: "Foto keluarga & sungkeman",
        location: "Pelaminan Pendopo",
        pic: "Tim Dokumentasi",
        note: "Urutan: orang tua mempelai wanita lalu pria",
      },
      {
        id: "rd-5",
        eventId: "ev-akad",
        startTime: "11:00",
        endTime: "11:30",
        title: "Ramah tamah sesi akad",
        location: "Area Taman Sisi Timur",
        pic: "Koordinator Konsumsi",
        note: "Transisi menuju resepsi siang",
      },
      {
        id: "rd-6",
        eventId: "ev-resepsi",
        startTime: "11:30",
        endTime: "12:00",
        title: "Kirab pengantin masuk area resepsi",
        location: "Gerbang Taman Aruna",
        pic: "MC & Pagar Bagus",
        note: "Musik gamelan akustik mengiringi",
      },
      {
        id: "rd-7",
        eventId: "ev-resepsi",
        startTime: "12:00",
        endTime: "14:00",
        title: "Jamuan makan & foto tamu",
        location: "Taman Aruna",
        pic: "Saji Rasa & Dokumentasi",
        note: "Cek isi ulang hidangan setiap 30 menit",
      },
    ],
    // Contoh uji persis PRD Bag. 4 & SKILL.md:
    // Pagu 50jt | Katering A 20jt, B 24jt, Deal 22jt | Dekorasi A 10jt, B 10jt | Total A 30jt, B 34jt, Proyeksi 32jt
    budgetItems: [
      {
        id: "b-kat",
        name: "Katering 250 porsi & gubukan",
        category: "Katering",
        eventId: "shared",
        planA: 20_000_000,
        planB: 24_000_000,
        agreedAmount: 22_000_000,
        vendorId: "v-kat",
      },
      {
        id: "b-dek",
        name: "Dekorasi pendopo & taman",
        category: "Dekorasi",
        eventId: "shared",
        planA: 10_000_000,
        planB: 10_000_000,
        agreedAmount: null,
        vendorId: "v-ven",
      },
    ],
    vendors: [
      {
        id: "v-ven",
        name: "Taman Aruna",
        category: "Venue",
        phone: "081122334455",
        link: "https://contoh.id/taman-aruna",
        eventId: "shared",
        status: "Penjajakan",
        quotedAmount: 18_500_000,
        dealAmount: null,
        pros: "Halaman joglo luas, parkir mudah, suasana asri",
        cons: "Batas suara musik pukul 21.00 WIB",
        budgetItemId: "b-dek",
        imageUrl: "/images/vendor-venue.jpg",
        archived: false,
        note: "Paket sudah termasuk dekorasi taman dasar & kursi akad.",
      },
      {
        id: "v-kat",
        name: "Saji Rasa",
        category: "Katering",
        phone: "081299887766",
        link: "https://contoh.id/saji-rasa",
        eventId: "shared",
        status: "Deal",
        quotedAmount: 22_000_000,
        dealAmount: 22_000_000,
        pros: "Test food sangat enak, porsi gubukan melimpah",
        cons: "Pelunasan wajib H-35",
        budgetItemId: "b-kat",
        imageUrl: "/images/vendor-catering.jpg",
        archived: false,
        note: "Kesepakatan 250 porsi prasmanan + 3 gubukan tradisional.",
      },
    ],
    installments: [
      {
        id: "inst-1",
        vendorId: "v-kat",
        budgetItemId: "b-kat",
        title: "DP Katering Saji Rasa",
        dueDate: "2027-04-20",
        amount: 5_000_000,
        paidAmount: 5_000_000,
      },
      {
        id: "inst-2",
        vendorId: "v-kat",
        budgetItemId: "b-kat",
        title: "Pelunasan Katering Saji Rasa",
        dueDate: "2027-05-15",
        amount: 17_000_000,
        paidAmount: 0,
      },
    ],
    payments: [
      {
        id: "pay-1",
        installmentId: "inst-1",
        budgetItemId: "b-kat",
        vendorId: "v-kat",
        title: "DP Katering Saji Rasa",
        amount: 5_000_000,
        paidAt: "2027-04-18",
        source: "savings",
        idempotencyKey: "seed-dp-kat-1",
      },
    ],
    savingsEntries: [
      {
        id: "sav-0",
        type: "initial",
        amount: 18_000_000,
        date: "2027-01-05",
        note: "Saldo awal tabungan bersama",
        paymentId: null,
      },
      {
        id: "sav-1",
        type: "deposit",
        amount: 12_000_000,
        date: "2027-03-10",
        note: "Setoran rutin Maret",
        paymentId: null,
      },
      {
        id: "sav-2",
        type: "withdrawal",
        amount: 5_000_000,
        date: "2027-04-18",
        note: "Pembayaran tertaut: DP Katering Saji Rasa",
        paymentId: "pay-1",
      },
    ],
    guests: buildInitialGuests(),
    gifts: [
      {
        id: "gift-1",
        name: "Set mukena & sajadah tenun",
        party: "Pria",
        quantity: 1,
        unitPrice: 850_000,
        actualAmount: 850_000,
        purchased: true,
        link: "",
        budgetItemId: null,
        linkedPaymentId: null,
      },
      {
        id: "gift-2",
        name: "Kain batik tulis & kebaya",
        party: "Pria",
        quantity: 1,
        unitPrice: 1_500_000,
        actualAmount: null,
        purchased: false,
        link: "https://contoh.id/batik-tulis",
        budgetItemId: null,
        linkedPaymentId: null,
      },
      {
        id: "gift-3",
        name: "Kemeja linen & sepatu kulit",
        party: "Wanita",
        quantity: 1,
        unitPrice: 1_200_000,
        actualAmount: null,
        purchased: false,
        link: "",
        budgetItemId: null,
        linkedPaymentId: null,
      },
    ],
    notes: [
      {
        id: "note-1",
        title: "Hasil diskusi keluarga soal susunan acara",
        content:
          "Akad dimulai tepat pukul 09.00 WIB agar tamu keluarga dari luar kota masih sempat beristirahat sebelum resepsi pukul 11.30 WIB.",
        eventId: "ev-akad",
        updatedAt: "2027-05-06T14:20:00",
        version: 2,
      },
      {
        id: "note-2",
        title: "Catatan pilihan menu Saji Rasa",
        content:
          "Plan A memakai nasi liwet + 3 gubukan. Plan B menambah 2 gubukan sate & es dawet. Keputusan final setelah konfirmasi jumlah tamu 15 Mei.",
        eventId: "ev-resepsi",
        updatedAt: "2027-05-08T19:45:00",
        version: 1,
      },
    ],
    inspirations: [
      {
        id: "ins-1",
        kind: "image",
        title: "Meja resepsi bunga putih & lilin",
        category: "Dekorasi",
        imageUrl: "/images/moodboard-decor.jpg",
        sizeKb: 280,
        note: "Palet ivory, sage, dan aksen emas hangat",
      },
      {
        id: "ins-2",
        kind: "image",
        title: "Pendopo taman lampu gantung senja",
        category: "Dekorasi",
        imageUrl: "/images/vendor-venue.jpg",
        sizeKb: 310,
        note: "Referensi pencahayaan hangat di joglo",
      },
      {
        id: "ins-3",
        kind: "image",
        title: "Kebaya akad ivory & ronce melati",
        category: "Busana",
        imageUrl: "/images/login-couple.jpg",
        sizeKb: 245,
        note: "Model sanggul dan ronce melati klasik",
      },
      {
        id: "ins-4",
        kind: "image",
        title: "Penataan prasmanan daun pisang",
        category: "Seserahan",
        imageUrl: "/images/vendor-catering.jpg",
        sizeKb: 295,
        note: "Sentuhan tradisional yang rapi dan bersih",
      },
      {
        id: "ins-5",
        kind: "link",
        title: "Referensi kotak seserahan akrilik & rotan",
        category: "Seserahan",
        externalUrl: "https://contoh.id/inspirasi-seserahan",
        note: "Tautan contoh hiasan bunga kering",
      },
    ],
    committee: [
      {
        id: "com-1",
        name: "Pak Hendra",
        role: "Ketua Panitia Keluarga",
        eventId: "shared",
        phone: "081223344556",
        note: "Koordinasi penghulu, saksi, dan sambutan keluarga",
      },
      {
        id: "com-2",
        name: "Mas Bagas",
        role: "PIC Tamu & Penerima VIP",
        eventId: "ev-resepsi",
        phone: "081355667788",
        note: "Mengatur meja keluarga besar dan buku tamu",
      },
      {
        id: "com-3",
        name: "Ibu Sari",
        role: "Koordinator Konsumsi & Seserahan",
        eventId: "ev-akad",
        phone: "085711223344",
        note: "Menjaga kotak seserahan dan berkoordinasi dengan Saji Rasa",
      },
    ],
    sessions: [
      {
        id: "sess-1",
        label: "Ponsel Rani · Chrome Android",
        lastSeen: "Aktif sekarang",
        current: true,
      },
      {
        id: "sess-2",
        label: "Ponsel Dimas · Safari iOS",
        lastSeen: "2 jam lalu",
        current: false,
      },
    ],
    announcements: [
      {
        id: "ann-1",
        title: "Selamat mempersiapkan hari bahagia",
        body: "Gunakan fitur Ekspor ZIP di menu Lainnya secara berkala untuk menyimpan arsip foto, tamu, dan laporan keuangan.",
        publishedAt: "2027-05-01",
        dismissed: false,
      },
    ],
  };
}
