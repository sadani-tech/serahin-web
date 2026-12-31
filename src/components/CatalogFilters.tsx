"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { SHOP_SEARCH_INPUT, SHOP_SELECT, ShopFilterRow } from "@/components/buyer/ShopFilterRow";
import { Select } from "@/components/ui";

type FilterSelect = { name: string; label: string; value?: string; options: { value: string; label: string }[] };

type Props = {
  action: string;
  q?: string;
  placeholder: string;
  /** Kosong = hanya pencarian. */
  selects?: FilterSelect[];
  searchLabel?: string;
  /** Filter lain di URL yang harus ikut terbawa saat mencari. */
  keep?: Record<string, string | undefined>;
  resetHref?: string;
};

export function CatalogFilters(props: Props) {
  // Isian mengikuti URL: pasang ulang saat URL berubah (reset, tombol Kembali).
  const key = JSON.stringify([props.q, props.selects?.map((select) => select.value)]);
  return <FilterForm key={key} {...props} />;
}

function FilterForm({ action, q, placeholder, selects = [], searchLabel = "Cari produk", keep = {}, resetHref }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(q ?? "");
  const [values, setValues] = useState(() => Object.fromEntries(selects.map((select) => [select.name, select.value ?? select.options[0]?.value ?? ""])));
  const active = selects.filter((select) => select.value && select.value !== "default").length;

  function apply(next: Record<string, string>) {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries({ ...keep, q: search.trim(), ...next })) if (value && value !== "default") query.set(name, value);
    const suffix = query.toString();
    startTransition(() => router.push(suffix ? `${action}?${suffix}` : action, { scroll: false }));
  }

  return (
    <form role="search" aria-busy={pending} onSubmit={(event) => { event.preventDefault(); apply(values); }} className={pending ? "opacity-60 transition-opacity" : ""}>
      <ShopFilterRow
        active={active}
        label={selects.length > 1 ? "Filter" : "Urutkan"}
        search={<input type="search" name="q" value={search} onChange={(event) => setSearch(event.target.value)} maxLength={120} placeholder={placeholder} aria-label={searchLabel} enterKeyHint="search" className={SHOP_SEARCH_INPUT} />}
      >
        {selects.length > 0 && <>{selects.map((select) => (
          <Select
            key={select.name}
            aria-label={select.label}
            value={values[select.name]}
            onChange={(event) => { const next = { ...values, [select.name]: event.target.value }; setValues(next); apply(next); }}
            className={SHOP_SELECT}
          >
            {select.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
        ))}
        {resetHref && <Link href={resetHref} scroll={false} className="inline-flex min-h-11 items-center justify-center px-2 text-sm font-bold text-brand-700 hover:underline">Hapus filter</Link>}</>}
      </ShopFilterRow>
    </form>
  );
}
