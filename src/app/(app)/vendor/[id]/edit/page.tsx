import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { PageHeader } from "@/components/page";
import { VendorForm } from "../../VendorForm";
import { updateVendor } from "../../actions";

export const dynamic = "force-dynamic";

type VendorDetail = {
  nama: string;
  kontak: string | null;
  spesialisasi: string | null;
  catatanUmum: string | null;
  pricelist: string | null;
};

export default async function EditVendorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let vendor: VendorDetail;
  try {
    vendor = await api.get<VendorDetail>(`/vendor/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const action = updateVendor.bind(null, id);

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader back={{ href: `/vendor/${id}`, label: vendor.nama }} title="Ubah vendor" />
      <VendorForm
        action={action}
        submitLabel="Simpan perubahan"
        initial={{
          nama: vendor.nama,
          kontak: vendor.kontak ?? undefined,
          spesialisasi: vendor.spesialisasi ?? undefined,
          catatanUmum: vendor.catatanUmum ?? undefined,
          pricelist: vendor.pricelist ?? undefined,
        }}
      />
    </div>
  );
}
