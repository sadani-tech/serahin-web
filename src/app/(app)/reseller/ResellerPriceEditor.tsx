"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CurrencyInput } from "@/components/CurrencyInput";
import { DataTable, PageIcon, SaveBar } from "@/components/page";
import { useToast } from "@/components/Toast";
import { Button, Card, Input, Select } from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import type { ResellerPriceItem, ResellerPriceList } from "@/lib/reseller";
import { saveResellerPrices } from "./actions";

type CutType = "PERCENT" | "AMOUNT";

/** Potongan persen dibulatkan ke Rp100 terdekat supaya harganya rapi. */
function cutPrice(price: number, type: CutType, value: number): number {
  return type === "AMOUNT" ? price - value : Math.round((price * (1 - value / 100)) / 100) * 100;
}

const valid = (item: ResellerPriceItem, raw: string) => raw === "" || (Number(raw) > 0 && Number(raw) < item.price);

export function ResellerPriceEditor({ list }: { list: ResellerPriceList }) {
  const saved = Object.fromEntries(list.items.map((item) => [item.productId, item.resellerPrice === null ? "" : String(item.resellerPrice)]));
  const [prices, setPrices] = useState<Record<string, string>>(saved);
  const [cutType, setCutType] = useState<CutType>("PERCENT");
  const [cut, setCut] = useState("");
  const [busy, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();

  const changed = list.items.filter((item) => prices[item.productId] !== saved[item.productId]);
  const invalid = list.items.filter((item) => !valid(item, prices[item.productId]));

  function fillAll() {
    const value = Number(cut);
    const next = list.items.map((item) => [item.productId, cutPrice(item.price, cutType, value)] as const);
    const skipped = next.filter(([id, price]) => !valid(list.items.find((item) => item.productId === id)!, String(price)));
    setPrices((current) => ({ ...current, ...Object.fromEntries(next.filter((entry) => !skipped.includes(entry)).map(([id, price]) => [id, String(price)])) }));
    if (skipped.length) toast.warning(`${skipped.length} produk dilewati karena potongannya terlalu besar atau terlalu kecil.`);
  }

  function save() {
    startTransition(async () => {
      const { error } = await saveResellerPrices(list.id, changed.map((item) => ({ productId: item.productId, price: prices[item.productId] === "" ? null : Number(prices[item.productId]) })));
      if (error) { toast.error(error); return; }
      toast.success("Harga reseller disimpan.");
      router.refresh();
    });
  }

  function noteOf(item: ResellerPriceItem) {
    const raw = prices[item.productId];
    if (raw === "") return <span className="text-sand-500">Memakai harga normal</span>;
    if (!valid(item, raw)) return <span className="font-bold text-rose-700">Harus di bawah {formatRupiah(item.price)}</span>;
    const price = Number(raw);
    if (item.costPrice === null) return <span className="text-sand-500">Hemat {formatRupiah(item.price - price)}</span>;
    const profit = price - item.costPrice;
    return profit < 0
      ? <span className="font-bold text-accent-700">Di bawah harga modal, rugi {formatRupiah(-profit)}</span>
      : <span className="text-sand-500">Untung {formatRupiah(profit)} per unit</span>;
  }

  return (
    <>
      <Card className="p-4 sm:p-5">
        <h2 className="text-base font-extrabold text-sand-900">Isi sekaligus</h2>
        <p className="mt-0.5 text-sm text-sand-500">Hitung dari harga normal, lalu ubah satu per satu bila perlu.</p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <Select aria-label="Jenis potongan" value={cutType} onChange={(event) => { setCutType(event.target.value as CutType); setCut(""); }} className="h-11 w-full min-[420px]:w-44">
            <option value="PERCENT">Potongan persen</option>
            <option value="AMOUNT">Potongan rupiah</option>
          </Select>
          <div className="w-32">
            {cutType === "PERCENT"
              ? <Input aria-label="Potongan dalam persen" type="number" inputMode="numeric" min={1} max={99} value={cut} onChange={(event) => setCut(event.target.value)} placeholder="Contoh: 10" className="h-11" />
              : <CurrencyInput aria-label="Potongan dalam rupiah" value={cut} onValueChange={setCut} placeholder="10.000" className="h-11" />}
          </div>
          <Button type="button" variant="secondary" disabled={!(Number(cut) > 0)} onClick={fillAll} className="min-h-11">Terapkan ke semua</Button>
          {list.items.some((item) => prices[item.productId] !== "") && (
            <Button type="button" variant="ghost" onClick={() => setPrices(Object.fromEntries(list.items.map((item) => [item.productId, ""])))} className="min-h-11">Kosongkan semua</Button>
          )}
        </div>
      </Card>
      {list.promotionName && <p className="rounded-2xl border border-sand-200 bg-white px-4 py-3 text-sm leading-6 text-sand-700">Batch PO ini juga punya promo <b>{list.promotionName}</b>. Promo dan harga reseller tidak digabung: reseller mendapat harga yang paling murah.</p>}
      <Card>
        <DataTable
          rows={list.items}
          rowKey={(item) => item.productId}
          columns={[
            { key: "produk", header: "Produk", mobile: "title", cell: (item) => (
              <div className="flex items-center gap-3">
                {item.imageUrl
                  // eslint-disable-next-line @next/next/no-img-element -- foto produk dari S3/CDN eksternal
                  ? <img src={item.imageUrl} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                  : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sand-100 text-sand-400"><PageIcon name="box" /></span>}
                <b className="min-w-0 break-words text-sand-900">{item.name}</b>
              </div>
            ) },
            { key: "normal", header: "Harga normal", align: "right", cell: (item) => <b className="text-sand-900">{formatRupiah(item.price)}</b> },
            { key: "modal", header: "Harga modal", align: "right", cell: (item) => item.costPrice === null ? <span className="text-sand-500">Belum diisi</span> : formatRupiah(item.costPrice) },
            { key: "reseller", header: "Harga reseller", className: "w-64", cell: (item) => (
              <div className="md:w-56">
                <CurrencyInput aria-label={`Harga reseller ${item.name}`} value={prices[item.productId]} onValueChange={(raw) => setPrices((current) => ({ ...current, [item.productId]: raw }))} placeholder="Harga normal" />
                <p className="mt-1 text-xs">{noteOf(item)}</p>
              </div>
            ) },
          ]}
        />
      </Card>
      <SaveBar note={invalid.length ? "Periksa harga yang ditandai merah." : changed.length ? `${changed.length} harga belum disimpan.` : undefined}>
        <Button type="button" onClick={save} disabled={busy || !changed.length || invalid.length > 0}>{busy ? "Menyimpan…" : "Simpan harga"}</Button>
      </SaveBar>
    </>
  );
}
