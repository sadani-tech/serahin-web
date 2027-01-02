import { type NextRequest, NextResponse } from "next/server";
import { api, ApiError } from "@/lib/api";

/**
 * Perantara chat dari browser ke backend, karena token sesi ada di cookie
 * httpOnly. Izin dan isi permintaannya diperiksa backend.
 */
type Context = { params: Promise<{ path: string[] }> };

async function forward(context: Context, call: (path: string) => Promise<unknown>) {
  const { path } = await context.params;
  if (!path.every((segment) => /^[\w-]+$/.test(segment))) return NextResponse.json({ message: "Alamat tidak ditemukan." }, { status: 404 });
  try {
    return NextResponse.json(await call(`/chat/${path.join("/")}`), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Permintaan gagal." }, { status: error instanceof ApiError ? error.status : 500 });
  }
}

const bodyOf = (request: NextRequest) => request.json().catch(() => undefined);

export function GET(request: NextRequest, context: Context) {
  return forward(context, (path) => api.get(path, Object.fromEntries(request.nextUrl.searchParams)));
}

export async function POST(request: NextRequest, context: Context) {
  const body = await bodyOf(request);
  return forward(context, (path) => api.post(path, body));
}
