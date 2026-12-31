"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ToastFeedback, useToast } from "@/components/Toast";
import { Select } from "@/components/ui";
import { WorkspaceDialog } from "@/components/ui/WorkspaceDialog";
import { createBroadcast, loadBroadcastOptions, previewBroadcast, type BroadcastOptions, type BroadcastPayload, type BroadcastPreview } from "./actions";
import { useNavLoading } from "@/hooks/useNavLoading";

type SellerOption = { id: string; name: string };

export function BroadcastComposer({ sellers, initialOptions }: { sellers: SellerOption[]; initialOptions?: BroadcastOptions }) {
  const [sellerId, setSellerId] = useState(initialOptions?.sellerId ?? "");
  const [options, setOptions] = useState<BroadcastOptions | undefined>(initialOptions);
  const [campaignId, setCampaignId] = useState("");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [readyForSettlement, setReadyForSettlement] = useState(true);
  const [excludePendingPayment, setExcludePendingPayment] = useState(true);
  const [preview, setPreview] = useState<BroadcastPreview>();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const { navigate } = useNavLoading();
  const selectedProduct = options?.products.find((product) => product.id === productId);

  const payload = useMemo<BroadcastPayload>(() => ({
    ...(sellerId ? { sellerId } : {}),
    name,
    purpose: readyForSettlement ? "SETTLEMENT_READY" : "ORDER_UPDATE",
    subject,
    body,
    ...(campaignId ? { campaignIds: [campaignId] } : {}),
    ...(productId ? { productIds: [productId] } : {}),
    ...(variantId ? { variantIds: [variantId] } : {}),
    readyForSettlement,
    excludePendingPayment,
  }), [sellerId, name, subject, body, campaignId, productId, variantId, readyForSettlement, excludePendingPayment]);

  function changeSeller(value: string) {
    setSellerId(value); setOptions(undefined); setCampaignId(""); setProductId(""); setVariantId(""); setPreview(undefined);
    if (!value) return;
    startTransition(async () => {
      const result = await loadBroadcastOptions(value);
      if (result.error) setError(result.error); else setOptions(result.data);
    });
  }

  function doPreview() {
    setError("");
    startTransition(async () => {
      const result = await previewBroadcast(payload);
      if (result.error) setError(result.error); else setPreview(result.data);
    });
  }

  async function send() {
    if (!preview) return;
    setError("");
    startTransition(async () => {
      const result = await createBroadcast(payload);
      if (result.error) return setError(result.error);
      toast.success("Broadcast masuk antrean pengiriman.");
      navigate("/broadcast");
      router.refresh();
    });
  }

  const ready = !!options && (productId || campaignId) && name.trim() && subject.trim() && body.trim();

  return <div>
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <section className="space-y-4 rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-base font-extrabold text-sand-900">1. Pilih penerima</h2>
        {sellers.length > 0 && <Field label="Seller"><Select value={sellerId} onChange={(event) => changeSeller(event.target.value)}><option value="">Pilih Seller</option>{sellers.map((seller) => <option value={seller.id} key={seller.id}>{seller.name}</option>)}</Select></Field>}
        <Field label="Batch PO"><Select value={campaignId} onChange={(event) => { setCampaignId(event.target.value); setPreview(undefined); }} disabled={!options}><option value="">Semua Batch PO</option>{options?.campaigns.map((campaign) => <option value={campaign.id} key={campaign.id}>{campaign.name}</option>)}</Select></Field>
        <Field label="Produk" hint="Pilih minimal satu: Batch PO, produk, atau keduanya."><Select value={productId} onChange={(event) => { setProductId(event.target.value); setVariantId(""); setPreview(undefined); }} disabled={!options}><option value="">Semua produk</option>{options?.products.map((product) => <option value={product.id} key={product.id}>{product.name}</option>)}</Select></Field>
        {selectedProduct && <Field label="Varian (opsional)"><Select value={variantId} onChange={(event) => { setVariantId(event.target.value); setPreview(undefined); }}><option value="">Semua varian</option>{selectedProduct.variants.map((variant) => <option value={variant.id} key={variant.id}>{variant.name}</option>)}</Select></Field>}
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-bold text-sand-700">Syarat tambahan</legend>
          <Check checked={readyForSettlement} onChange={(value) => { setReadyForSettlement(value); setPreview(undefined); }} title="Hanya yang siap dilunasi" note="DP sudah terverifikasi dan masih ada sisa tagihan." />
          <Check checked={excludePendingPayment} onChange={(value) => { setExcludePendingPayment(value); setPreview(undefined); }} title="Lewati yang pembayarannya sedang diperiksa" note="Supaya Buyer tidak membayar dua kali." />
        </fieldset>
      </section>
      <section className="space-y-4 rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-base font-extrabold text-sand-900">2. Tulis pesan</h2>
        <Field label="Judul email"><input value={subject} onChange={(event) => { setSubject(event.target.value); setPreview(undefined); }} className="input" placeholder="Produkmu sudah siap dilunasi" /></Field>
        <Field label="Isi pesan"><textarea value={body} onChange={(event) => { setBody(event.target.value); setPreview(undefined); }} rows={8} className="input" placeholder="Kabar baik! Produk pesananmu sudah masuk tahap pelunasan." /></Field>
        <Field label="Nama broadcast" hint="Hanya untuk catatan Anda, tidak terlihat oleh Buyer."><input value={name} onChange={(event) => { setName(event.target.value); setPreview(undefined); }} className="input" placeholder="Pelunasan Produk A, September" /></Field>
        <ToastFeedback error={error} />
        <div className="flex flex-col gap-3 border-t border-sand-100 pt-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs leading-5 text-sand-500">Belum ada email yang dikirim di langkah ini.</p><button type="button" disabled={pending || !ready} onClick={doPreview} className="min-h-11 w-full shrink-0 rounded-full bg-brand-600 px-5 text-sm font-extrabold text-white disabled:opacity-50 sm:w-auto">{pending ? "Menghitung..." : "Periksa penerima dan pesan"}</button></div>
      </section>
    </div>
    {preview && <WorkspaceDialog title="Periksa broadcast" onClose={() => setPreview(undefined)} wide footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-sand-500">Email akan dikirim ke {preview.recipientCount} orang.</p><div className="flex gap-2"><button type="button" onClick={() => setPreview(undefined)} className="min-h-11 flex-1 rounded-full border border-sand-300 px-4 text-sm font-bold sm:flex-none">Ubah lagi</button><button type="button" disabled={pending || preview.recipientCount === 0} onClick={send} className="min-h-11 flex-1 rounded-full bg-brand-600 px-5 text-sm font-extrabold text-white disabled:opacity-50 sm:flex-none">{pending ? "Mengantrekan..." : "Kirim broadcast"}</button></div></div>}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-3"><p className="text-xs font-extrabold text-sand-500">Tampilan email</p><div className="overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-sm"><div className="space-y-2 border-b border-sand-100 bg-sand-50 px-5 py-4 text-sm"><p><span className="inline-block w-16 text-sand-500">Subjek</span><strong className="text-sand-900">{subject}</strong></p><p><span className="inline-block w-16 text-sand-500">Kepada</span><span>Buyer yang memenuhi kriteria</span></p></div><div className="min-h-48 whitespace-pre-wrap break-words px-5 py-6 text-sm leading-7 text-sand-800">{body}</div></div><p className="text-xs text-sand-500">Nama broadcast: {name}</p></div>
        <aside className="space-y-4"><div className="rounded-2xl bg-brand-50 p-5 text-brand-900"><p className="text-sm font-bold text-brand-800">Penerima</p><strong className="mt-2 block text-4xl">{preview.recipientCount}</strong><small>Maksimum {preview.maximumRecipients} per broadcast</small></div><div><h3 className="text-xs font-extrabold text-sand-500">Tidak disertakan</h3><dl className="mt-2 space-y-2">{Object.entries(preview.excluded).map(([key, value]) => <div key={key} className="flex justify-between gap-2 text-xs"><dt className="text-sand-600">{excludedLabel[key] ?? key}</dt><dd className="font-extrabold text-sand-900">{value}</dd></div>)}</dl></div><div className="border-t border-sand-100 pt-3"><h3 className="text-xs font-extrabold text-sand-500">Contoh penerima</h3>{preview.sample.map((item) => <div className="mt-2 text-xs" key={item.email}><b className="text-sand-900">{item.name}</b><p className="break-all text-sand-500">{item.email} · {item.orderCount} pesanan</p></div>)}</div></aside>
      </div><ToastFeedback error={error} />
    </WorkspaceDialog>}
  </div>;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) { return <label className="block text-sm font-bold text-sand-700"><span className="mb-1.5 block">{label}</span>{children}{hint && <span className="mt-1.5 block text-xs font-normal text-sand-500">{hint}</span>}</label>; }
function Check({ checked, onChange, title, note }: { checked: boolean; onChange: (value: boolean) => void; title: string; note: string }) {
  return <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-sand-200 p-3 text-sm transition has-checked:border-brand-300 has-checked:bg-brand-50"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" /><span><b className="text-sand-900">{title}</b><small className="block text-sand-500">{note}</small></span></label>;
}
const excludedLabel: Record<string, string> = { noEmail: "Tidak punya email", malformedEmail: "Format email salah", noOutstandingBalance: "Sudah lunas", pendingPayment: "Pembayaran sedang diperiksa", duplicate: "Email yang sama" };
