import { NextResponse } from "next/server";
import { getCustomerAuthContext } from "@/lib/security";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const ctx = await getCustomerAuthContext();
    if (!ctx || ctx.licenseStatus !== "active" || !ctx.deviceRegistered) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }

    const { path } = await context.params;
    const objectPath = path.join("/");

    // Isolasi folder: objek milik user harus berada di bawah prefix userId/
    if (!objectPath.startsWith(`${ctx.userId}/`)) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.storage
      .from("wedding-media")
      .download(objectPath);

    if (error || !data) {
      return NextResponse.json({ error: "Berkas tidak ditemukan." }, { status: 404 });
    }

    const arrayBuffer = await data.arrayBuffer();
    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": data.type || "image/jpeg",
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server." }, { status: 500 });
  }
}
