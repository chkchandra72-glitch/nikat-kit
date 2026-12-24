"use client";

import React from "react";
import { AppShell } from "@/components/AppShell";
import { AuthScreens } from "@/components/AuthScreens";
import { DashboardScreen } from "@/components/DashboardScreen";
import { KeuanganScreen } from "@/components/KeuanganScreen";
import { LainnyaScreen } from "@/components/LainnyaHub";
import { PersiapanScreen } from "@/components/PersiapanScreen";
import { TamuScreen } from "@/components/TamuScreen";
import { useWedding } from "@/components/WeddingContext";

export default function HomePage() {
  const { authMode, activeTab } = useWedding();

  if (authMode !== "app") {
    return <AuthScreens />;
  }

  return (
    <AppShell>
      {activeTab === "beranda" && <DashboardScreen />}
      {activeTab === "persiapan" && <PersiapanScreen />}
      {activeTab === "keuangan" && <KeuanganScreen />}
      {activeTab === "tamu" && <TamuScreen />}
      {activeTab === "lainnya" && <LainnyaScreen />}
    </AppShell>
  );
}
