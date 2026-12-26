"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Download,
  FileText,
  MapPin,
  Plus,
  Trash2,
  User,
  X,
} from "lucide-react";
import { getTaskStats } from "@/lib/calculations";
import {
  diffDays,
  findOverlappingRundownIds,
  formatTanggalID,
  timeToMinutes,
} from "@/lib/format";
import {
  exportChecklistPdf,
  exportDocumentsPdf,
  exportRundownPdf,
} from "@/lib/pdf-export";
import { DocumentItem, PartySide, PersiapanSubTab } from "@/lib/types";
import { useWedding } from "./WeddingContext";

export function PersiapanScreen() {
  const {
    state,
    persiapanTab,
    setPersiapanTab,
    selectedEventFilter,
    setSelectedEventFilter,
    toggleTask,
    addTask,
    deleteTask,
    generateTemplateTasksForEvent,
    addDocument,
    updateDocumentStatus,
    deleteDocument,
    addRundownItem,
    deleteRundownItem,
  } = useWedding();

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskCategory, setTaskCategory] = useState("Umum");
  const [taskParty, setTaskParty] = useState<PartySide>("Bersama");
  const [taskEventId, setTaskEventId] = useState(state.events[0]?.id ?? "");
  const [taskDue, setTaskDue] = useState("");
  const [taskNote, setTaskNote] = useState("");
  const [partyFilter, setPartyFilter] = useState<"all" | PartySide>("all");

  const [showDocModal, setShowDocModal] = useState(false);
  const [docTitle, setDocTitle] = useState("");
  const [docEventId, setDocEventId] = useState(state.events[0]?.id ?? "");
  const [docParty, setDocParty] = useState<DocumentItem["party"]>("Bersama");
  const [docDue, setDocDue] = useState("");
  const [docNote, setDocNote] = useState("");

  const [showRundownModal, setShowRundownModal] = useState(false);
  const [rdEventId, setRdEventId] = useState(state.events[0]?.id ?? "");
  const [rdStart, setRdStart] = useState("08:30");
  const [rdEnd, setRdEnd] = useState("09:30");
  const [rdTitle, setRdTitle] = useState("");
  const [rdLoc, setRdLoc] = useState("");
  const [rdPic, setRdPic] = useState("");
  const [rdNote, setRdNote] = useState("");
  const [rdError, setRdError] = useState<string | null>(null);

  const stats = getTaskStats(state.tasks, selectedEventFilter);

  const filteredTasks = state.tasks.filter((t) => {
    const matchEvent = selectedEventFilter === "all" ? true : t.eventId === selectedEventFilter;
    const matchParty = partyFilter === "all" ? true : t.party === partyFilter;
    return matchEvent && matchParty;
  });

  const needsReviewTasks = filteredTasks.filter((t) => !t.completed && t.needsReview);
  const thisWeekTasks = filteredTasks.filter((t) => {
    if (t.completed || t.needsReview || !t.dueDate) return false;
    const d = diffDays(state.simulatedToday, t.dueDate);
    return d !== null && d <= 7;
  });
  const upcomingTasks = filteredTasks.filter((t) => {
    if (t.completed || t.needsReview) return false;
    if (!t.dueDate) return true;
    const d = diffDays(state.simulatedToday, t.dueDate);
    return d === null || d > 7;
  });
  const completedTasks = filteredTasks.filter((t) => t.completed);

  const activeRundownEventId =
    selectedEventFilter !== "all" ? selectedEventFilter : state.events[0]?.id ?? "";
  const activeRundownEvent = state.events.find((e) => e.id === activeRundownEventId);
  const rundownItems = state.rundown
    .filter((r) => r.eventId === activeRundownEventId)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  const overlapIds = findOverlappingRundownIds(rundownItems);

  const filteredDocs = state.documents.filter((d) => {
    const matchEvent = selectedEventFilter === "all" ? true : d.eventId === selectedEventFilter;
    const matchParty = partyFilter === "all" ? true : d.party === partyFilter;
    return matchEvent && matchParty;
  });

  const tabs: { id: PersiapanSubTab; label: string }[] = [
    { id: "checklist", label: "Checklist" },
    { id: "dokumen", label: "Dokumen" },
    { id: "rundown", label: "Rundown" },
  ];

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    addTask({
      title: taskTitle.trim(),
      category: taskCategory,
      party: taskParty,
      eventId: taskEventId,
      offsetDays: null,
      dueDate: taskDue,
      manualOverride: true,
      completed: false,
      note: taskNote.trim(),
    });
    setTaskTitle("");
    setTaskParty("Bersama");
    setTaskDue("");
    setTaskNote("");
    setShowTaskModal(false);
  };

  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    addDocument({
      title: docTitle.trim(),
      eventId: docEventId,
      party: docParty,
      status: "Belum",
      dueDate: docDue,
      note: docNote.trim(),
    });
    setDocTitle("");
    setDocDue("");
    setDocNote("");
    setShowDocModal(false);
  };

  const handleSaveRundown = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rdTitle.trim()) return;
    if (timeToMinutes(rdEnd) <= timeToMinutes(rdStart)) {
      setRdError("Waktu selesai harus lebih akhir daripada waktu mulai.");
      return;
    }
    setRdError(null);
    addRundownItem({
      eventId: rdEventId,
      startTime: rdStart,
      endTime: rdEnd,
      title: rdTitle.trim(),
      location: rdLoc.trim() || "Lokasi menyusul",
      pic: rdPic.trim() || "-",
      note: rdNote.trim(),
    });
    setRdTitle("");
    setRdLoc("");
    setRdPic("");
    setRdNote("");
    setShowRundownModal(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {persiapanTab === "rundown" && (
            <button
              type="button"
              onClick={() => setPersiapanTab("checklist")}
              aria-label="Kembali ke Checklist Persiapan"
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <h1 className="font-serif-display text-[30px] leading-tight font-semibold">
            {persiapanTab === "rundown" ? "Rundown" : "Persiapan"}
          </h1>
        </div>

        {/* Pemilih Acara */}
        <select
          aria-label="Filter acara persiapan"
          value={persiapanTab === "rundown" ? activeRundownEventId : selectedEventFilter}
          onChange={(e) => setSelectedEventFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium max-w-[160px]"
        >
          {persiapanTab !== "rundown" && <option value="all">Semua acara</option>}
          {state.events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
        </select>
      </div>

      {/* Segmented Tabs: Checklist | Dokumen | Rundown */}
      <div
        role="tablist"
        aria-label="Bagian persiapan"
        className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
      >
        {tabs.map((t) => {
          const active = persiapanTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setPersiapanTab(t.id)}
              className={`h-10 rounded-full text-xs font-semibold transition-colors ${
                active
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CHECKLIST (F03) */}
      {persiapanTab === "checklist" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="font-medium tabular-nums">
                {stats.completed} dari {stats.total} selesai
              </span>
              <span className="font-semibold text-[var(--accent-primary)] tabular-nums">
                {stats.percent}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden mt-2">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                style={{ width: `${stats.percent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <PartyFilterBar value={partyFilter} onChange={setPartyFilter} />
            </div>
            <button
              type="button"
              onClick={() => exportChecklistPdf(state, selectedEventFilter, partyFilter)}
              aria-label="Unduh PDF Checklist"
              className="h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-[var(--bg-subtle)]"
            >
              <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>PDF</span>
            </button>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center space-y-3">
              <p className="text-sm text-[var(--text-secondary)]">
                Belum ada tugas untuk acara ini.
              </p>
              {selectedEventFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => generateTemplateTasksForEvent(selectedEventFilter)}
                  className="px-4 h-11 rounded-xl bg-[var(--bg-subtle)] text-xs font-semibold"
                >
                  Buat dari template H-365 s.d. H-1
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {needsReviewTasks.length > 0 && (
                <TaskSection
                  title="Perlu ditinjau (tenggat terlewat setelah geser jadwal)"
                  tasks={needsReviewTasks}
                  events={state.events}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                  highlightWarning
                />
              )}

              {thisWeekTasks.length > 0 && (
                <TaskSection
                  title="Minggu ini"
                  tasks={thisWeekTasks}
                  events={state.events}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                />
              )}

              {upcomingTasks.length > 0 && (
                <TaskSection
                  title="Mendatang & tanpa tenggat"
                  tasks={upcomingTasks}
                  events={state.events}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                />
              )}

              {completedTasks.length > 0 && (
                <TaskSection
                  title="Selesai"
                  tasks={completedTasks}
                  events={state.events}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                />
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setTaskEventId(
                selectedEventFilter !== "all" ? selectedEventFilter : state.events[0]?.id ?? ""
              );
              setShowTaskModal(true);
            }}
            className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah tugas</span>
          </button>
        </div>
      )}

      {/* TAB 2: DOKUMEN ADMINISTRASI (F22) */}
      {persiapanTab === "dokumen" && (
        <div className="space-y-4">
          <div className="rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            Pantau status berkas administrasi secara mandiri. Nikah Kit tidak meminta unggahan foto KTP atau menggantikan daftar resmi instansi.
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <PartyFilterBar value={partyFilter} onChange={setPartyFilter} />
            </div>
            <button
              type="button"
              onClick={() => exportDocumentsPdf(state, selectedEventFilter, partyFilter)}
              aria-label="Unduh PDF Dokumen"
              className="h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-[var(--bg-subtle)]"
            >
              <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>PDF</span>
            </button>
          </div>

          {filteredDocs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-sm text-[var(--text-secondary)]">
              Belum ada daftar dokumen untuk acara ini.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {filteredDocs.map((doc) => {
                const ev = state.events.find((e) => e.id === doc.eventId);
                return (
                  <li
                    key={doc.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <FileText className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                        <div>
                          <p className="text-sm font-semibold">{doc.title}</p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {ev?.name ?? "Umum"} ·{" "}
                            {doc.party === "Pria"
                              ? "Pengantin Pria"
                              : doc.party === "Wanita"
                              ? "Pengantin Perempuan"
                              : "Bersama"}
                            {doc.dueDate ? ` · Target ${formatTanggalID(doc.dueDate)}` : ""}
                          </p>
                          {doc.note && (
                            <p className="text-xs text-[var(--text-secondary)] mt-1">{doc.note}</p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteDocument(doc.id)}
                        aria-label={`Hapus dokumen ${doc.title}`}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger)]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(["Belum", "Proses", "Selesai"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateDocumentStatus(doc.id, st)}
                          className={`px-3 h-8 rounded-full text-xs font-medium border transition-colors ${
                            doc.status === st
                              ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent"
                              : "bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <button
            type="button"
            onClick={() => {
              setDocEventId(
                selectedEventFilter !== "all" ? selectedEventFilter : state.events[0]?.id ?? ""
              );
              setShowDocModal(true);
            }}
            className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah dokumen</span>
          </button>
        </div>
      )}

      {/* TAB 3: RUNDOWN (F13 - menjaga menu Persiapan tetap aktif!) */}
      {persiapanTab === "rundown" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)] min-w-0">
              <Calendar className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span className="truncate">
                {activeRundownEvent?.name ?? "Acara"} ·{" "}
                {activeRundownEvent?.date
                  ? formatTanggalID(activeRundownEvent.date)
                  : "Tanggal belum diatur"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => exportRundownPdf(state, activeRundownEventId)}
              aria-label="Unduh PDF Rundown"
              className="h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-[var(--bg-subtle)]"
            >
              <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Unduh PDF</span>
            </button>
          </div>

          {overlapIds.size > 0 && (
            <div
              role="alert"
              className="rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning)] px-4 py-3 text-xs font-medium flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Ada kegiatan pada acara ini yang waktunya bertumpang tindih. Periksa item bertanda peringatan di bawah.
              </span>
            </div>
          )}

          {rundownItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-sm text-[var(--text-secondary)]">
              Jadwal acara ini masih kosong. Tambahkan kegiatan pertamamu.
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <ol className="relative space-y-4">
                {rundownItems.map((item, idx) => {
                  const isOverlap = overlapIds.has(item.id);
                  const isLast = idx === rundownItems.length - 1;
                  return (
                    <li key={item.id} className="relative flex gap-3.5">
                      <div className="w-16 shrink-0 text-xs font-semibold tabular-nums pt-0.5">
                        <div>{item.startTime}</div>
                        <div className="text-[11px] font-normal text-[var(--text-secondary)]">
                          s.d. {item.endTime}
                        </div>
                      </div>

                      <div className="relative flex flex-col items-center">
                        <span
                          className={`w-3 h-3 rounded-full mt-1.5 shrink-0 ${
                            isOverlap ? "bg-[var(--status-warning)]" : "bg-[var(--accent-primary)]"
                          }`}
                        />
                        {!isLast && (
                          <span className="w-0.5 flex-1 bg-[var(--border-subtle)] my-1" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold">{item.title}</p>
                          <button
                            type="button"
                            onClick={() => deleteRundownItem(item.id)}
                            aria-label={`Hapus kegiatan ${item.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger)] shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)] mt-1">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" /> {item.location}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <User className="w-3.5 h-3.5" /> PIC: {item.pic}
                          </span>
                        </div>
                        {item.note && (
                          <p className="text-xs text-[var(--text-secondary)] mt-1">{item.note}</p>
                        )}
                        {isOverlap && (
                          <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-[11px] font-semibold">
                            <Clock className="w-3 h-3" /> Bentrok jam
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setRdEventId(activeRundownEventId);
              setShowRundownModal(true);
            }}
            className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah kegiatan</span>
          </button>
        </div>
      )}

      {/* Modal Tambah Tugas */}
      {showTaskModal && (
        <ModalDialog title="Tambah Tugas" onClose={() => setShowTaskModal(false)}>
          <form onSubmit={handleSaveTask} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Nama tugas
              </label>
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Mis. Fitting kebaya ibu"
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Acara acuan
                </label>
                <select
                  value={taskEventId}
                  onChange={(e) => setTaskEventId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  {state.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Kategori
                </label>
                <select
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  <option value="Umum">Umum</option>
                  <option value="Vendor">Vendor</option>
                  <option value="Dekorasi">Dekorasi</option>
                  <option value="Busana">Busana</option>
                  <option value="Tamu">Tamu</option>
                  <option value="Keuangan">Keuangan</option>
                  <option value="Dokumen">Dokumen</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Pihak penanggung jawab
              </label>
              <select
                value={taskParty}
                onChange={(e) => setTaskParty(e.target.value as PartySide)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              >
                <option value="Bersama">Bersama</option>
                <option value="Pria">Pengantin Pria</option>
                <option value="Wanita">Pengantin Perempuan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Tenggat (opsional)
              </label>
              <input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Catatan
              </label>
              <textarea
                rows={2}
                value={taskNote}
                onChange={(e) => setTaskNote(e.target.value)}
                className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan tugas
            </button>
          </form>
        </ModalDialog>
      )}

      {/* Modal Tambah Dokumen */}
      {showDocModal && (
        <ModalDialog title="Tambah Dokumen" onClose={() => setShowDocModal(false)}>
          <form onSubmit={handleSaveDoc} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Nama dokumen / berkas
              </label>
              <input
                type="text"
                required
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Mis. Surat rekomendasi pindah nikah"
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Acara
                </label>
                <select
                  value={docEventId}
                  onChange={(e) => setDocEventId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  {state.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Pihak
                </label>
                <select
                  value={docParty}
                  onChange={(e) => setDocParty(e.target.value as DocumentItem["party"])}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  <option value="Bersama">Bersama</option>
                  <option value="Pria">Pengantin Pria</option>
                  <option value="Wanita">Pengantin Perempuan</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Target selesai
              </label>
              <input
                type="date"
                value={docDue}
                onChange={(e) => setDocDue(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Catatan
              </label>
              <input
                type="text"
                value={docNote}
                onChange={(e) => setDocNote(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan dokumen
            </button>
          </form>
        </ModalDialog>
      )}

      {/* Modal Tambah Kegiatan Rundown */}
      {showRundownModal && (
        <ModalDialog title="Tambah Kegiatan Rundown" onClose={() => setShowRundownModal(false)}>
          <form onSubmit={handleSaveRundown} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Acara
              </label>
              <select
                value={rdEventId}
                onChange={(e) => setRdEventId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              >
                {state.events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Mulai
                </label>
                <input
                  type="time"
                  required
                  value={rdStart}
                  onChange={(e) => setRdStart(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Selesai
                </label>
                <input
                  type="time"
                  required
                  value={rdEnd}
                  onChange={(e) => setRdEnd(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Nama kegiatan
              </label>
              <input
                type="text"
                required
                value={rdTitle}
                onChange={(e) => setRdTitle(e.target.value)}
                placeholder="Mis. Foto bersama sahabat"
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Lokasi
                </label>
                <input
                  type="text"
                  value={rdLoc}
                  onChange={(e) => setRdLoc(e.target.value)}
                  placeholder="Pelaminan"
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  PIC (teks)
                </label>
                <input
                  type="text"
                  value={rdPic}
                  onChange={(e) => setRdPic(e.target.value)}
                  placeholder="Mas Bagas"
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Catatan
              </label>
              <input
                type="text"
                value={rdNote}
                onChange={(e) => setRdNote(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            {rdError && (
              <p role="alert" className="text-xs text-[var(--status-danger)] bg-[var(--status-danger-bg)] p-2.5 rounded-xl">
                {rdError}
              </p>
            )}
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan kegiatan
            </button>
          </form>
        </ModalDialog>
      )}
    </div>
  );
}

function TaskSection({
  title,
  tasks,
  events,
  onToggle,
  onDelete,
  highlightWarning,
}: {
  title: string;
  tasks: ReturnType<typeof useWedding>["state"]["tasks"];
  events: ReturnType<typeof useWedding>["state"]["events"];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  highlightWarning?: boolean;
}) {
  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <h2
        className={`text-xs font-semibold uppercase tracking-wider mb-2 ${
          highlightWarning ? "text-[var(--status-warning)]" : "text-[var(--text-secondary)]"
        }`}
      >
        {title} ({tasks.length})
      </h2>
      <ul className="divide-y divide-[var(--border-subtle)]">
        {tasks.map((task) => {
          const ev = events.find((e) => e.id === task.eventId);
          return (
            <li key={task.id} className="py-1.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onToggle(task.id)}
                className="flex items-center gap-3 text-left py-1.5 flex-1 min-w-0 touch-target"
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border-2 ${
                    task.completed
                      ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                      : "border-[var(--text-secondary)]/50"
                  }`}
                >
                  {task.completed && <Check className="w-3.5 h-3.5" />}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      task.completed ? "line-through text-[var(--text-secondary)]" : ""
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {ev?.name ?? "Umum"} ·{" "}
                    {task.party === "Pria"
                      ? "Pengantin Pria"
                      : task.party === "Wanita"
                      ? "Pengantin Perempuan"
                      : "Bersama"}{" "}
                    · {task.dueDate ? formatTanggalID(task.dueDate) : "Tanpa tenggat"}
                    {task.manualOverride ? " · Manual" : ""}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDelete(task.id)}
                aria-label={`Hapus tugas ${task.title}`}
                className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger)] shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PartyFilterBar({
  value,
  onChange,
}: {
  value: "all" | PartySide;
  onChange: (next: "all" | PartySide) => void;
}) {
  const options: { id: "all" | PartySide; label: string }[] = [
    { id: "all", label: "Semua" },
    { id: "Pria", label: "Pengantin Pria" },
    { id: "Wanita", label: "Pengantin Perempuan" },
    { id: "Bersama", label: "Bersama" },
  ];
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`px-3.5 h-8 rounded-full text-xs font-semibold shrink-0 border transition-colors ${
            value === opt.id
              ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent"
              : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function ModalDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-[430px] max-h-[88vh] bg-[var(--bg-surface)] rounded-t-3xl sm:rounded-2xl border border-[var(--border-subtle)] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <h2 className="font-serif-display text-xl font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${title}`}
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
