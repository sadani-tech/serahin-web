import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { api, ApiError } from "@/lib/api";
import { RichText } from "@/components/RichText";
import { PublicPageShell } from "@/components/PublicPageShell";
import { formatTanggal } from "@/lib/format";

export const dynamic = "force-dynamic";

type StaticPage = {
  judul: string;
  konten: string;
  updatedAt: string;
};

async function fetchPage(slug: string): Promise<StaticPage | null> {
  try {
    return await api.get<StaticPage>(`/cms/public/pages/${slug}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchPage(slug);
  return {
    title: page ? `${page.judul} — Serahin` : "Halaman tidak ditemukan — Serahin",
  };
}

export default async function PublicStaticPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await fetchPage(slug);
  if (!page) notFound();

  return (
    <PublicPageShell title={page.judul} note={`Diperbarui ${formatTanggal(page.updatedAt)}`}>
      <RichText html={page.konten} />
    </PublicPageShell>
  );
}
