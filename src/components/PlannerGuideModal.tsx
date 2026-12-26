"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  Sparkles,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useWedding } from "./WeddingContext";

interface GuideStep {
  title: string;
  badge: string;
  summary: string;
  tips: string[];
  actionLabel: string;
  onAction: () => void;
  icon: React.ComponentType<{ className?: string }>;
}

export function PlannerGuideModal() {
  const {
    state,
    showGuideModal,
    setShowGuideModal,
    setActiveTab,
    navigateToPersiapan,
    navigateToKeuangan,
    navigateToLainnyaSub,
  } = useWedding();

  const [stepIndex, setStepIndex] = useState(0);

  if (!showGuideModal) return null;

  const closeAndReset = () => {
    setShowGuideModal(false);
    setStepIndex(0);
  };

  const steps: GuideStep[] = [
    {
      badge: "Langkah 1 · Beranda",
      title: "Kenali Beranda & Personalisasi Kartu",
      summary:
        "Semua ringkasan penting—hitung mundur acara utama, tugas terdekat, tagihan berikutnya, dan pengingat H-7—tampil dalam satu layar awal.",
      tips: [
        "Ketuk tombol Atur kartu di pojok kanan banner pengantin untuk mengganti nama pasangan, warna, atau mengunggah foto latar pribadi.",
        "Ketuk ikon lonceng di kanan atas untuk melihat pengingat tugas dan cicilan vendor yang mendesak.",
      ],
      actionLabel: "Lihat Profil & Acara",
      onAction: () => {
        closeAndReset();
        navigateToLainnyaSub("acara");
      },
      icon: Sparkles,
    },
    {
      badge: "Langkah 2 · Persiapan",
      title: "Atur Checklist, Dokumen, & Rundown",
      summary:
        "Tugas persiapan otomatis dihitung mundur dari tanggal acara utama dan dapat dipilah berdasarkan pihak keluarga.",
      tips: [
        "Gunakan filter Semua / Bersama / Pengantin Pria / Pengantin Perempuan pada tab Checklist dan Dokumen.",
        "Susun jadwal menit-ke-menit di tab Rundown—sistem otomatis memberi tanda bila ada jam kegiatan yang bentrok.",
      ],
      actionLabel: "Buka Persiapan",
      onAction: () => {
        closeAndReset();
        navigateToPersiapan("checklist");
      },
      icon: CalendarCheck2,
    },
    {
      badge: "Langkah 3 · Keuangan",
      title: "Pantau Anggaran, Plan A/B, & Sisa Tagihan",
      summary:
        "Bandingkan dua skenario biaya (Plan A dan Plan B) secara bebas tanpa mengubah DP atau kontrak yang sudah disepakati.",
      tips: [
        "Masukkan rincian pos biaya dan catat setiap pembayaran/DP di tab Bayar agar Sisa tagihan terhitung otomatis.",
        "Gunakan tab Tabungan untuk menghitung target menabung bulanan, serta menu Vendor saya untuk membandingkan penawaran vendor.",
      ],
      actionLabel: "Buka Keuangan",
      onAction: () => {
        closeAndReset();
        navigateToKeuangan("anggaran");
      },
      icon: Wallet,
    },
    {
      badge: "Langkah 4 · Tamu & Seserahan",
      title: "Kelola Daftar Tamu & Draf WhatsApp",
      summary:
        "Catat nama tamu, kelompok keluarga, jumlah orang (pax), dan siapkan pesan undangan WhatsApp tanpa perlu mengetik ulang.",
      tips: [
        "Impor banyak nama sekaligus atau tambah satu per satu beserta acara yang dihadiri.",
        "Ketuk ikon pesan untuk pratinjau draf WhatsApp dan kirim langsung lewat aplikasi WhatsApp perangkatmu.",
      ],
      actionLabel: "Buka Tamu",
      onAction: () => {
        closeAndReset();
        setActiveTab("tamu");
      },
      icon: Users,
    },
    {
      badge: "Langkah 5 · Lainnya & Keamanan",
      title: "Moodboard, Panitia, Tema, & Cadangan ZIP",
      summary:
        "Akun ini dapat dipakai berdua dengan pasangan pada maksimal 2 perangkat aktif secara bersamaan.",
      tips: [
        "Kelola foto profil, susunan panitia, seserahan, moodboard, catatan diskusi, dan tema (Ivory Sage, Rose, Midnight) di menu Lainnya.",
        "Secara berkala unduh arsip ZIP di menu Perangkat & unduh ZIP untuk menyimpan salinan Excel dan foto moodboard.",
      ],
      actionLabel: "Buka Menu Lainnya",
      onAction: () => {
        closeAndReset();
        setActiveTab("lainnya");
      },
      icon: BookOpen,
    },
  ];

  const current = steps[stepIndex];
  const Icon = current.icon;
  const isLast = stepIndex === steps.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panduan penggunaan NikahKit"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-[460px] bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-t-3xl sm:rounded-3xl border border-[var(--border-subtle)] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header Modal */}
        <div className="px-5 pt-5 pb-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <BrandLogo variant="header" />
          </div>
          <button
            type="button"
            onClick={closeAndReset}
            aria-label="Tutup panduan penggunaan"
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Konten Langkah */}
        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] text-[11px] font-semibold">
              <Icon className="w-3.5 h-3.5" />
              {current.badge}
            </span>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              {stepIndex + 1} dari {steps.length}
            </span>
          </div>

          <div>
            <h2 className="font-serif-display text-2xl font-semibold leading-snug">
              {current.title}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              Halo <strong className="text-[var(--text-primary)]">{state.coupleName}</strong> —{" "}
              {current.summary}
            </p>
          </div>

          <ul className="space-y-2.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3.5">
            {current.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={current.onAction}
            className="w-full h-10 rounded-xl border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] bg-[var(--accent-soft)]/35 hover:bg-[var(--accent-soft)]/60 text-xs font-semibold transition-colors"
          >
            {current.actionLabel} →
          </button>

          {/* Indikator Langkah */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {steps.map((s, idx) => (
              <button
                key={s.badge}
                type="button"
                aria-label={`Pilih langkah ${idx + 1}`}
                onClick={() => setStepIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIndex
                    ? "w-6 bg-[var(--accent-primary)]"
                    : "w-2 bg-[var(--border-subtle)] hover:bg-[var(--text-secondary)]/40"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer Navigasi Langkah */}
        <div className="px-5 pb-5 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 bg-[var(--bg-surface)]">
          <button
            type="button"
            onClick={() =>
              stepIndex === 0 ? closeAndReset() : setStepIndex((i) => Math.max(0, i - 1))
            }
            className="h-11 px-4 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1"
          >
            {stepIndex > 0 && <ChevronLeft className="w-4 h-4" />}
            <span>{stepIndex === 0 ? "Lewati" : "Sebelumnya"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              isLast ? closeAndReset() : setStepIndex((i) => Math.min(steps.length - 1, i + 1))
            }
            className="flex-1 h-11 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <span>{isLast ? "Mulai Rencanakan" : "Berikutnya"}</span>
            {!isLast && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
