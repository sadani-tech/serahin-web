"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DatePicker } from "@/components/DatePicker";
import { Dropdown } from "@/components/Dropdown";
import { formatTanggal } from "@/lib/format";

type Option = { value: string; label: string };

export type FilterField =
  | { type: "search"; name: string; label?: string; placeholder: string }
  | { type: "select"; name: string; label: string; all: string; options: Option[] }
  /** Satu pilihan urutan yang mengisi dua parameter, mis. "createdAt:desc". */
  | { type: "sort"; name: string; orderName: string; label?: string; options: Option[]; defaultValue: string }
  | { type: "period"; from: string; to: string; label?: string };

function wib(offsetDays = 0, base = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(base.getTime() + offsetDays * 86400000));
}

function periods(): (Option & { from: string; to: string })[] {
  const today = wib();
  const [year, month] = today.split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  const lastMonth = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
  const lastDay = new Date(Date.UTC(lastMonth.y, lastMonth.m, 0)).getUTCDate();
  return [
    { value: "7", label: "7 hari terakhir", from: wib(-6), to: today },
    { value: "30", label: "30 hari terakhir", from: wib(-29), to: today },
    { value: "month", label: "Bulan ini", from: `${year}-${pad(month)}-01`, to: today },
    { value: "last", label: "Bulan lalu", from: `${lastMonth.y}-${pad(lastMonth.m)}-01`, to: `${lastMonth.y}-${pad(lastMonth.m)}-${pad(lastDay)}` },
    { value: "year", label: "Tahun ini", from: `${year}-01-01`, to: today },
  ];
}

/**
 * Filter daftar yang sama di semua halaman. Pilihan langsung diterapkan tanpa
 * tombol "Terapkan", filter aktif tampil sebagai label yang bisa dihapus satu
 * per satu, dan di HP isian selain pencarian dilipat di balik tombol Filter.
 */
export function FilterBar({ fields }: { fields: FilterField[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [customPeriod, setCustomPeriod] = useState(false);

  function apply(patch: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("page");
    const query = params.toString();
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  const value = (name: string) => searchParams.get(name) ?? "";
  const search = fields.find((f) => f.type === "search");
  const rest = fields.filter((f) => f.type !== "search");
  const presets = periods();
  // Satu atau dua pilihan tanpa pencarian tidak perlu dilipat di HP.
  const foldable = !!search || rest.length > 2;

  const chips: { key: string; label: string; clear: Record<string, undefined> }[] = [];
  for (const field of fields) {
    if (field.type === "search" && value(field.name)) chips.push({ key: field.name, label: `“${value(field.name)}”`, clear: { [field.name]: undefined } });
    if (field.type === "select" && value(field.name)) chips.push({ key: field.name, label: `${field.label}: ${field.options.find((o) => o.value === value(field.name))?.label ?? value(field.name)}`, clear: { [field.name]: undefined } });
    if (field.type === "period" && (value(field.from) || value(field.to))) {
      const from = value(field.from), to = value(field.to);
      const preset = presets.find((p) => p.from === from && p.to === to);
      chips.push({ key: field.from, label: preset?.label ?? (from && to ? `${formatTanggal(from)} – ${formatTanggal(to)}` : from ? `Sejak ${formatTanggal(from)}` : `Sampai ${formatTanggal(to)}`), clear: { [field.from]: undefined, [field.to]: undefined } });
    }
  }
  const hiddenActive = chips.filter((c) => c.key !== search?.name).length;
  const clearAll = Object.assign({}, ...chips.map((c) => c.clear)) as Record<string, undefined>;
  const fieldWidth = rest.length > 3 ? "md:w-40" : "md:w-48";
  const labelClass = "mb-1.5 block text-xs font-bold text-sand-500";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-sand-200 bg-white p-3 shadow-sm sm:p-4" aria-busy={pending}>
      {pending && <div className="absolute inset-x-0 top-0 h-1 overflow-hidden" aria-hidden="true"><div className="nav-progress h-full w-2/5 rounded-full bg-accent-500" /></div>}
      <div className="flex flex-wrap items-end gap-3">
        {search && (
          <form
            role="search"
            // Kunci dari alamat: isian ikut kosong saat label pencarian dihapus.
            key={value(search.name)}
            onSubmit={(event) => {
              event.preventDefault();
              apply({ [search.name]: String(new FormData(event.currentTarget).get(search.name) ?? "").trim() || undefined });
            }}
            className="min-w-0 flex-1 basis-0 md:min-w-56"
          >
            <label className="block">
              <span className={`${labelClass} hidden md:block`}>{search.label ?? "Cari"}</span>
              <span className="relative block">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sand-400" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                <input
                  type="search"
                  name={search.name}
                  defaultValue={value(search.name)}
                  placeholder={search.placeholder}
                  enterKeyHint="search"
                  className="block h-11 w-full rounded-xl border border-sand-300 bg-white pl-10 pr-16 text-sm text-sand-900 transition placeholder:text-sand-400 hover:border-sand-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 [&::-webkit-search-cancel-button]:hidden"
                />
                <button type="submit" className="absolute right-1.5 top-1/2 h-8 -translate-y-1/2 rounded-lg px-2.5 text-sm font-bold text-brand-700 hover:bg-brand-50">Cari</button>
              </span>
            </label>
          </form>
        )}
        {foldable && rest.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-bold md:hidden ${open || hiddenActive ? "border-brand-500 bg-brand-50 text-brand-800" : "border-sand-300 bg-white text-sand-700"} ${search ? "" : "w-full justify-center"}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-4 w-4" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" /></svg>
            Filter{hiddenActive > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-xs text-white">{hiddenActive}</span>}
          </button>
        )}
        <div className={`basis-full gap-3 md:contents ${foldable ? "grid-cols-1 min-[420px]:grid-cols-2" : "grid-cols-2"} ${open || !foldable ? "grid" : "hidden"}`}>
          {rest.map((field) => {
            if (field.type === "select") return (
              <label key={field.name} className={`block min-w-0 ${fieldWidth}`}>
                <span className={labelClass}>{field.label}</span>
                <Dropdown value={value(field.name)} onChange={(e) => apply({ [field.name]: e.target.value || undefined })} aria-label={field.label} className="h-11 w-full">
                  <option value="">{field.all}</option>
                  {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Dropdown>
              </label>
            );
            if (field.type === "sort") {
              const current = value(field.name) ? `${value(field.name)}:${value(field.orderName) || "desc"}` : field.defaultValue;
              return (
                <label key={field.name} className={`block min-w-0 ${fieldWidth}`}>
                  <span className={labelClass}>{field.label ?? "Urutkan"}</span>
                  <Dropdown value={field.options.some((o) => o.value === current) ? current : field.defaultValue} aria-label={field.label ?? "Urutkan"} className="h-11 w-full"
                    onChange={(e) => { const [sort, order] = e.target.value.split(":"); apply(e.target.value === field.defaultValue ? { [field.name]: undefined, [field.orderName]: undefined } : { [field.name]: sort, [field.orderName]: order }); }}>
                    {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </Dropdown>
                </label>
              );
            }
            if (field.type !== "period") return null;
            const from = value(field.from), to = value(field.to);
            const preset = presets.find((p) => p.from === from && p.to === to)?.value;
            const custom = customPeriod || (!preset && !!(from || to));
            return (
              <div key={field.from} className="contents">
                <label className="block min-w-0 md:w-44">
                  <span className={labelClass}>{field.label ?? "Periode"}</span>
                  <Dropdown value={custom ? "custom" : preset ?? ""} aria-label={field.label ?? "Periode"} className="h-11 w-full"
                    onChange={(e) => {
                      const next = e.target.value;
                      if (next === "custom") return setCustomPeriod(true);
                      setCustomPeriod(false);
                      const p = presets.find((row) => row.value === next);
                      apply({ [field.from]: p?.from, [field.to]: p?.to });
                    }}>
                    <option value="">Semua waktu</option>
                    {presets.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                    <option value="custom">Pilih tanggal…</option>
                  </Dropdown>
                </label>
                {custom && (
                  <div className="grid grid-cols-2 gap-3 col-span-full md:w-80">
                    <div className="min-w-0"><span className={labelClass}>Dari</span><DatePicker key={from} defaultValue={from} onChange={(v) => apply({ [field.from]: v || undefined })} aria-label="Dari tanggal" className="h-11" /></div>
                    <div className="min-w-0"><span className={labelClass}>Sampai</span><DatePicker key={to} defaultValue={to} onChange={(v) => apply({ [field.to]: v || undefined })} aria-label="Sampai tanggal" className="h-11" /></div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-sand-100 pt-3">
          {chips.map((chip) => (
            <button key={chip.key} type="button" onClick={() => apply(chip.clear)} aria-label={`Hapus filter ${chip.label}`} className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full bg-brand-50 pl-3 pr-2 text-xs font-bold text-brand-800 transition hover:bg-brand-100">
              <span className="truncate">{chip.label}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg>
            </button>
          ))}
          {chips.length > 1 && <button type="button" onClick={() => { setCustomPeriod(false); apply(clearAll); }} className="min-h-8 px-2 text-xs font-bold text-sand-500 underline-offset-2 hover:text-sand-800 hover:underline">Hapus semua</button>}
        </div>
      )}
    </div>
  );
}
