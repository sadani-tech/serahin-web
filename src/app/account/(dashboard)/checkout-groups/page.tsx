import Link from "next/link";
import { api } from "@/lib/api";
import { CHECKOUT_GROUP_STATUS } from "@/lib/domain";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { PageHeader, Pill } from "@/components/page";
import { Card, EmptyState, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

type CheckoutGroup = {
  id: string;
  status: "AWAITING_PAYMENT" | "PENDING_VERIFICATION" | "PAID" | "REJECTED" | "CANCELLED";
  totalAmountTarget: number;
  createdAt: string;
  orders: { orderId: string; campaignTitle: string; status: string; allocatedAmount: number }[];
};

export default async function CheckoutGroupsPage() {
  const groups = await api.get<CheckoutGroup[]>("/buyer/checkout-groups");

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader back={{ href: "/account", label: "Pesanan" }} title="Bayar sekaligus" description="Beberapa pesanan dari toko yang sama, dibayar dalam satu transfer." />
      <Card>
        {groups.length > 0 ? (
          <ul className="divide-y divide-sand-100">
            {groups.map((group) => {
              const status = CHECKOUT_GROUP_STATUS[group.status];
              return (
                <li key={group.id}>
                  <Link href={`/account/checkout-groups/${group.id}`} className="flex items-start justify-between gap-4 px-4 py-4 hover:bg-sand-50 sm:px-5">
                    <span className="min-w-0">
                      <span className="block break-words font-bold leading-6 text-sand-900">{group.orders.map((o) => o.campaignTitle).join(", ")}</span>
                      <span className="mt-0.5 block text-sm text-sand-500">{group.orders.length} pesanan · {formatTanggal(group.createdAt)}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1.5"><strong className="tabular-nums text-sand-900">{formatRupiah(group.totalAmountTarget)}</strong><Pill tone={status.tone}>{status.label}</Pill></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="Belum ada pesanan yang dibayar sekaligus" description="Pilih dua Batch PO atau lebih dari toko yang sama di keranjang, lalu tekan Bayar sekaligus." action={<LinkButton href="/cart">Buka keranjang</LinkButton>} />
        )}
      </Card>
    </main>
  );
}
