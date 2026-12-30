"use client";

import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/revamp/IconSprite";

type FilterSelect = { name: string; label: string; value?: string; options: { value: string; label: string }[] };

type Props = {
  action: string;
  q?: string;
  placeholder: string;
  selects: FilterSelect[];
  /** Filter lain di URL yang harus ikut terbawa saat mencari. */
  keep?: Record<string, string | undefined>;
  resetHref?: string;
};

/** Pencarian selalu terlihat; pilihan lain dilipat di HP agar produk cepat tampak. */
export function CatalogFilters(props: Props) {
  // Input tak terkontrol: pasang ulang saat URL berubah (reset, tombol Kembali).
  const key = JSON.stringify([props.q, props.selects.map((select) => select.value)]);
  return <FilterForm key={key} {...props} />;
}

function FilterForm({ action, q, placeholder, selects, keep = {}, resetHref }: Props) {
  const [open, setOpen] = useState(false);
  const active = selects.filter((select) => select.value && select.value !== "default").length;
  return (
    <Form action={action} className="k-filters" data-open={open} role="search">
      {Object.entries(keep).map(([name, value]) => value ? <input key={name} type="hidden" name={name} value={value} /> : null)}
      <div className="k-filters__bar">
        <label className="k-filters__search">
          <span className="sr-only">Cari produk</span>
          <Icon name="search" />
          <input type="search" name="q" defaultValue={q ?? ""} maxLength={120} placeholder={placeholder} enterKeyHint="search" />
        </label>
        <button type="submit" className="k-filters__submit">Cari</button>
        <button type="button" className="k-filters__toggle" aria-expanded={open} aria-controls="k-filters-options" onClick={() => setOpen(!open)}>
          <Icon name="filter" />Filter{active > 0 && <span className="k-filters__count">{active}</span>}
        </button>
      </div>
      <div className="k-filters__options" id="k-filters-options">
        {selects.map((select) => (
          <label key={select.name}>
            {select.label}
            <select name={select.name} defaultValue={select.value ?? select.options[0]?.value} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
              {select.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        ))}
        {resetHref && <Link href={resetHref} className="k-filters__reset">Reset filter</Link>}
      </div>
    </Form>
  );
}
