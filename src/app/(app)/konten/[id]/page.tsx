import { ActionForm } from "@/components/ActionForm";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { PageHeader, Pill } from "@/components/page";
import { LinkButton } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import type { PageStatus } from "@/lib/types";
import { StaticPageForm } from "../StaticPageForm";
import { updateStaticPage, deleteStaticPage } from "../actions";

export const dynamic = "force-dynamic";

type StaticPageDetail = {
  id: string;
  judul: string;
  slug: string;
  konten: string;
  status: PageStatus;
  urutan: number;
};

export default async function KontenEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let page: StaticPageDetail;
  try {
    page = await api.get<StaticPageDetail>(`/cms/pages/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const updateAction = updateStaticPage.bind(null, id);
  const deleteAction = deleteStaticPage.bind(null, id);

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader
        back={{ href: "/konten", label: "Konten" }}
        title={page.judul}
        badge={<Pill tone={page.status === "PUBLISH" ? "good" : "muted"}>{page.status === "PUBLISH" ? "Tampil" : "Draf"}</Pill>}
        actions={page.status === "PUBLISH" && <LinkButton href={`/halaman/${page.slug}`} target="_blank" variant="secondary">Lihat halaman</LinkButton>}
      />

      <StaticPageForm
        action={updateAction}
        initial={{
          judul: page.judul,
          slug: page.slug,
          konten: page.konten,
          status: page.status,
          urutan: page.urutan,
        }}
        submitLabel="Simpan perubahan"
      />

      <ActionForm action={deleteAction} success="Halaman dihapus." confirm={{ title: `Hapus halaman "${page.judul}"?`, description: "Halaman tidak lagi bisa dibuka pengunjung.", confirmLabel: "Hapus" }} className="text-center">
        <SubmitButton variant="ghost" className="!text-rose-700 hover:!bg-rose-50" loadingText="Menghapus…">Hapus halaman ini</SubmitButton>
      </ActionForm>
    </div>
  );
}
