import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/security";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { adminAnnouncementSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Akses admin ditolak." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminAnnouncementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const serviceClient = createAdminSupabaseClient();
  const { data, error } = await serviceClient
    .from("announcements")
    .insert({
      title: parsed.data.title,
      body: parsed.data.body,
      is_published: parsed.data.isPublished ?? true,
      created_by: admin.user.id,
    })
    .select("id, title, body, published_at, is_published")
    .single();

  if (error) {
    return NextResponse.json({ error: "Gagal menerbitkan pengumuman." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, announcement: data });
}

export async function PATCH(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Akses admin ditolak." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body?.id || typeof body.isPublished !== "boolean") {
    return NextResponse.json({ error: "Data tidak lengkap." }, { status: 400 });
  }

  const serviceClient = createAdminSupabaseClient();
  const { error } = await serviceClient
    .from("announcements")
    .update({ is_published: body.isPublished })
    .eq("id", body.id);

  if (error) {
    return NextResponse.json({ error: "Gagal memperbarui pengumuman." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
