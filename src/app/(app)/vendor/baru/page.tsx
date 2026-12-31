import { PageHeader } from "@/components/page";
import { VendorForm } from "../VendorForm";
import { createVendor } from "../actions";

export default function VendorBaruPage() {
  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader back={{ href: "/vendor", label: "Vendor" }} title="Tambah vendor" />
      <VendorForm action={createVendor} submitLabel="Simpan vendor" />
    </div>
  );
}
