import { PageHeader } from "@/components/page";
import { StaticPageForm } from "../StaticPageForm";
import { createStaticPage } from "../actions";

export default function KontenBaruPage() {
  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader back={{ href: "/konten", label: "Konten" }} title="Tambah halaman" />
      <StaticPageForm action={createStaticPage} submitLabel="Simpan halaman" />
    </div>
  );
}
