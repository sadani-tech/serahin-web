"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { applyReseller } from "@/app/account/reseller-actions";
import { LeaveResellerButton } from "@/components/buyer/LeaveResellerButton";
import { PageIcon } from "@/components/page";
import { useToast } from "@/components/Toast";
import { Button, Field, FormError, LinkButton, Textarea } from "@/components/ui";
import { WorkspaceDialog } from "@/components/ui/WorkspaceDialog";
import { formatTanggal } from "@/lib/format";
import type { StoreReseller as Membership } from "@/lib/reseller";

type Props = {
  store: { slug: string; name: string };
  loggedIn: boolean;
  accepts: boolean;
  membership: Membership | null;
  /** Kembali dari halaman masuk: formulir langsung dibuka. */
  openForm: boolean;
};

/** Status dan pengajuan reseller di halaman toko. */
export function StoreReseller({ store, loggedIn, accepts, membership, openForm }: Props) {
  const canApply = accepts && !membership?.reapplyAt && membership?.status !== "PENDING" && membership?.status !== "ACTIVE";
  const [open, setOpen] = useState(openForm && loggedIn && canApply);
  const closedBySeller = membership?.decidedBy === "SELLER" && (membership.status === "REJECTED" || membership.status === "ENDED");

  if (membership?.status === "ACTIVE") {
    return (
      <Row title="Anda reseller toko ini" action={<LeaveResellerButton id={membership.id} storeSlug={store.slug} storeName={store.name} pending={false} />}>
        Produk yang punya harga reseller sudah menampilkan harga khusus Anda.
      </Row>
    );
  }
  if (membership?.status === "PENDING") {
    return (
      <Row title="Pengajuan reseller Anda menunggu jawaban toko" action={<LeaveResellerButton id={membership.id} storeSlug={store.slug} storeName={store.name} pending />}>
        Jawabannya kami kirim ke email Anda. Sementara itu, Anda tetap bisa belanja dengan harga normal.
      </Row>
    );
  }
  if (closedBySeller) {
    return (
      <>
        <Row title={membership.status === "REJECTED" ? "Pengajuan reseller Anda belum disetujui" : "Anda tidak lagi menjadi reseller toko ini"} action={canApply && <Button type="button" variant="secondary" onClick={() => setOpen(true)}>Ajukan lagi</Button>}>
          {membership.decisionReason && <>Alasan toko: “{membership.decisionReason}”. </>}
          {membership.reapplyAt ? `Anda bisa mengajukan lagi mulai ${formatTanggal(membership.reapplyAt)}.` : !accepts && "Toko ini sedang tidak menerima pengajuan."}
        </Row>
        {open && <ApplyDialog store={store} onClose={() => setOpen(false)} />}
      </>
    );
  }
  if (!accepts) return null;
  return (
    <>
      <Row title="Mau menjual lagi produk toko ini?" action={loggedIn
        ? <Button type="button" variant="secondary" onClick={() => setOpen(true)}>Ajukan jadi reseller</Button>
        : <LinkButton variant="secondary" href={`/account/login?callbackUrl=${encodeURIComponent(`/store/${store.slug}?reseller=1`)}`}>Ajukan jadi reseller</LinkButton>}>
        Reseller mendapat harga khusus dari toko.
      </Row>
      {open && <ApplyDialog store={store} onClose={() => setOpen(false)} />}
    </>
  );
}

function Row({ title, action, children }: { title: string; action: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label="Reseller" className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-sand-200 bg-white px-4 py-3.5 shadow-sm sm:px-6">
      <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700 sm:grid"><PageIcon name="tag" /></span>
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="text-sm font-extrabold text-sand-900 sm:text-base">{title}</h2>
        <p className="text-sm leading-6 text-sand-600">{children}</p>
      </div>
      {action}
    </section>
  );
}

function ApplyDialog({ store, onClose }: { store: Props["store"]; onClose: () => void }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      const result = await applyReseller(store.slug, message);
      if (result.error) return setError(result.error);
      toast.success(`Pengajuan terkirim ke ${store.name}.`);
      onClose();
      router.refresh();
    });
  }

  return (
    <WorkspaceDialog title={`Ajukan jadi reseller ${store.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <FormError message={error} />}
        <Field label="Pesan untuk toko" hint="Opsional. Ceritakan di mana dan kepada siapa Anda berjualan.">
          <Textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={4} maxLength={500} placeholder="Contoh: Saya jualan tas di Instagram, biasanya 20 pesanan sebulan." />
        </Field>
        <p className="rounded-xl bg-sand-50 px-4 py-3 text-sm leading-6 text-sand-600">Toko akan melihat nama, email, dan nomor WhatsApp di akun Anda. Harga reseller berlaku setelah toko menyetujui.</p>
        <div className="flex gap-2 sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} className="min-h-11 flex-1 sm:flex-none">Batal</Button>
          <Button type="submit" disabled={busy} className="min-h-11 flex-1 sm:flex-none">{busy ? "Mengirim…" : "Kirim pengajuan"}</Button>
        </div>
      </form>
    </WorkspaceDialog>
  );
}
