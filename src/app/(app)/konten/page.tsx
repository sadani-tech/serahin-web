import Link from "next/link";
import { api } from "@/lib/api";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { DataTable, PageHeader, Pill, Tabs } from "@/components/page";
import { formatWaktu } from "@/lib/format";
import type { PageStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

type PageRow = {
  id: string;
  judul: string;
  slug: string;
  status: PageStatus;
  updatedAt: string;
};

export default async function KontenPage() {
  const [pages, testimonials] = await Promise.all([
    api.listAll<PageRow>("/cms/pages"),
    api.get<{ status: "DRAFT" | "PUBLISHED" }[]>("/cms/testimonials"),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader title="Konten" description="Isi yang tampil di halaman publik Serahin." actions={<LinkButton href="/konten/baru">+ Tambah halaman</LinkButton>} />
      <Tabs label="Bagian konten" items={[
        { href: "/konten", label: "Halaman", active: true },
        { href: "/konten/faq", label: "FAQ", active: false },
        { href: "/konten/testimoni", label: "Testimoni", active: false, count: testimonials.filter((t) => t.status === "DRAFT").length || undefined },
      ]} />
      <Card>
        {pages.length === 0 ? (
          <EmptyState title="Belum ada halaman" description="Contohnya Syarat dan Ketentuan atau Tentang Kami." action={<LinkButton href="/konten/baru">+ Tambah halaman</LinkButton>} />
        ) : (
          <DataTable
            rows={pages}
            rowKey={(page) => page.id}
            columns={[
              { key: "judul", header: "Judul", mobile: "title", cell: (page) => <><Link href={`/konten/${page.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{page.judul}</Link><p className="text-xs text-sand-500">/{page.slug}</p></> },
              { key: "status", header: "Status", mobile: "aside", cell: (page) => <Pill tone={page.status === "PUBLISH" ? "good" : "muted"}>{page.status === "PUBLISH" ? "Tampil" : "Draf"}</Pill> },
              { key: "waktu", header: "Terakhir diubah", cell: (page) => formatWaktu(page.updatedAt) },
            ]}
          />
        )}
      </Card>
    </div>
  );
}
