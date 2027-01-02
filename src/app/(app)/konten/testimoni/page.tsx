import { ActionForm } from "@/components/ActionForm";
import Link from "next/link";
import { api } from "@/lib/api";
import { PageHeader, Pill, Tabs } from "@/components/page";
import { SubmitButton } from "@/components/SubmitButton";
import { Card, CardHeader, EmptyState } from "@/components/ui";
import { formatWaktu } from "@/lib/format";
import { publishTestimonial, unpublishTestimonial, deleteTestimonialAction } from "./actions";

export const dynamic = "force-dynamic";

type TestimonialRow = {
  id: string;
  customerName: string;
  productLabel: string | null;
  quote: string;
  rating: number | null;
  orderId: string | null;
  isVerified: boolean;
  status: "DRAFT" | "PUBLISHED";
  nameAnonymized: boolean;
  createdAt: string;
  seller: { id: string; slug: string; businessName: string } | null;
  order: { id: string; publicToken: string; status: string } | null;
};

export default async function TestimoniPage() {
  const rows = await api.get<TestimonialRow[]>("/cms/testimonials");
  // Ulasan yang belum diputuskan ditaruh di atas.
  const sorted = [...rows].sort((a, b) => Number(a.status === "PUBLISHED") - Number(b.status === "PUBLISHED"));
  const drafts = rows.filter((row) => row.status === "DRAFT").length;

  return (
    <div className="space-y-5">
      <PageHeader title="Konten" description="Isi yang tampil di halaman publik Serahin." />
      <Tabs label="Bagian konten" items={[
        { href: "/konten", label: "Halaman", active: false },
        { href: "/konten/faq", label: "FAQ", active: false },
        { href: "/konten/testimoni", label: "Testimoni", active: true, count: drafts || undefined },
      ]} />
      <Card>
        <CardHeader title={drafts ? `${drafts} ulasan belum ditampilkan` : "Semua ulasan sudah ditampilkan"} subtitle="Ulasan dari Buyer baru muncul di toko setelah Anda tampilkan." />
        {sorted.length === 0 ? <EmptyState title="Belum ada testimoni" description="Buyer bisa menulis ulasan setelah pesanannya selesai." /> : (
          <ul className="divide-y divide-sand-100">
            {sorted.map((row) => (
              <li key={row.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
                <div className="min-w-0 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className="text-sm text-sand-900">{row.nameAnonymized ? `${row.customerName.charAt(0)}***` : row.customerName}</b>
                    {row.rating ? <span className="text-sm text-accent-600" aria-label={`${row.rating} dari 5 bintang`}>{"★".repeat(row.rating)}<span className="text-sand-300">{"★".repeat(5 - row.rating)}</span></span> : null}
                    {row.status === "PUBLISHED" && <Pill tone="good">Tampil</Pill>}
                  </div>
                  <p className="mt-1 text-sm leading-6 text-sand-700">{row.quote}</p>
                  <p className="mt-1 text-xs text-sand-500">{[row.seller?.businessName, row.productLabel, formatWaktu(row.createdAt)].filter(Boolean).join(" · ")}{row.order && <> · <Link href={`/pesanan/${row.order.id}`} className="font-bold text-brand-700 hover:underline">Lihat pesanan</Link></>}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <ActionForm action={(row.status === "PUBLISHED" ? unpublishTestimonial : publishTestimonial).bind(null, row)} success={row.status === "PUBLISHED" ? "Ulasan disembunyikan." : "Ulasan ditampilkan."}>
                    <SubmitButton variant={row.status === "PUBLISHED" ? "secondary" : "primary"} loadingText="Menyimpan…">{row.status === "PUBLISHED" ? "Sembunyikan" : "Tampilkan"}</SubmitButton>
                  </ActionForm>
                  <ActionForm action={deleteTestimonialAction.bind(null, row.id)} success="Ulasan dihapus." confirm={{ title: "Hapus ulasan ini?", description: "Ulasan dihapus permanen.", confirmLabel: "Hapus" }}>
                    <SubmitButton variant="ghost" className="!text-rose-700 hover:!bg-rose-50" loadingText="Menghapus…">Hapus</SubmitButton>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
