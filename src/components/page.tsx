import Link from "next/link";
import type { ReactNode } from "react";
import { BackLink } from "@/components/ListReturn";
import { ActiveTabScroll } from "@/components/ActiveTabScroll";
import { SortableTh } from "@/components/SortableTh";

// Kerangka halaman dashboard (Admin & Seller): header, tab, angka ringkas,
// daftar tugas, dan tabel yang menjadi kartu di layar kecil. Dipakai bersama
// supaya setiap halaman punya susunan yang sama: judul → tab → filter → isi.

type IconName =
  | "alert" | "arrow" | "back" | "bag" | "box" | "calendar" | "card" | "chat" | "check" | "clock" | "coins" | "mail" | "refund" | "tag" | "trend" | "truck" | "users" | "wallet";

const ICON: Record<IconName, ReactNode> = {
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5M12 16h.01" /></>,
  arrow: <path d="M9 6l6 6-6 6" />,
  back: <path d="M15 18l-6-6 6-6" />,
  bag: <><path d="M6 7h12l1.5 14h-15L6 7Z" /><path d="M9 10V6a3 3 0 0 1 6 0v4" /></>,
  box: <><path d="m21 8-9-5-9 5 9 5 9-5Z" /><path d="M3 8v8l9 5 9-5V8M12 13v8" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  card: <><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19M6.5 15h4" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  coins: <><ellipse cx="12" cy="6.5" rx="7.5" ry="3" /><path d="M4.5 6.5v5.5c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6.5M4.5 12v5.5c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V12" /></>,
  chat: <path d="M4 5.5h16v11H9.5L5 20v-3.5H4z" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  refund: <><path d="M4 9h11a5 5 0 0 1 0 10H9" /><path d="M8 5 4 9l4 4" /></>,
  tag: <><path d="M3 11.5V4h7.5L21 14.5 14.5 21 3 11.5Z" /><path d="M7.5 8.5h.01" /></>,
  trend: <><path d="M4 17 10 11l4 3.5L20 8" /><path d="M15 8h5v5" /></>,
  truck: <><path d="M3 6h11v10H3zM14 9.5h4l3 3.5v3h-7" /><circle cx="7" cy="17.5" r="1.75" /><circle cx="17" cy="17.5" r="1.75" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.5 3.5 5.2" /></>,
  wallet: <><path d="M4 7a2 2 0 0 1 2-2h11v3" /><rect x="4" y="8" width="17" height="12" rx="2" /><path d="M16.5 14h.01" /></>,
};

export function PageIcon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {ICON[name]}
    </svg>
  );
}

export function PageHeader({ title, description, back, backAlso, badge, actions }: {
  title: ReactNode;
  description?: ReactNode;
  /** Tautan kembali ke daftar, untuk halaman detail. */
  back?: { href: string; label: string };
  /** Daftar lain yang juga membuka halaman ini; dipakai bila itu yang terakhir dibuka. */
  backAlso?: { href: string; label: string }[];
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header>
      {back && <BackLink back={back} also={backAlso} icon={<PageIcon name="back" className="h-4 w-4" />} />}
      <div className="flex flex-col gap-x-6 gap-y-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="min-w-0 break-words text-2xl font-extrabold tracking-tight text-sand-900 sm:text-[1.75rem] sm:leading-9">{title}</h1>
          {badge}
          </div>
          {description && <div className="mt-1 max-w-3xl text-sm leading-6 text-sand-500">{description}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export type TabItem = { href: string; label: string; active: boolean; count?: number; /** Angka keterangan saja, bukan antrean. */ quiet?: boolean };

/** Tab berbentuk pil. Angka hanya tampil bila ada yang perlu ditangani. */
export function Tabs({ label, items, quiet = false }: {
  label: string;
  items: TabItem[];
  /** Angka hanya keterangan jumlah, bukan antrean yang harus ditangani. */
  quiet?: boolean;
}) {
  return (
    <nav aria-label={label}>
      <ActiveTabScroll active={items.find((item) => item.active)?.href ?? ""}>
      <div className="flex w-max gap-1 rounded-full border border-sand-200 bg-white p-1 shadow-sm">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            scroll={false}
            aria-current={item.active ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-bold transition ${item.active ? "bg-brand-600 text-white" : "text-sand-600 hover:bg-brand-50 hover:text-brand-700"}`}
          >
            {item.label}
            {item.count !== undefined && item.count > 0 && (
              <span className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-xs leading-4 tabular-nums ${quiet || item.quiet ? (item.active ? "bg-white/20 text-white" : "bg-sand-100 text-sand-600") : item.active ? "bg-sun-300 text-sand-900" : "bg-sun-200 text-sand-900"}`}>{item.count}</span>
            )}
          </Link>
        ))}
      </div>
      </ActiveTabScroll>
    </nav>
  );
}

export type Tone = "default" | "good" | "warn" | "danger";
const TONE_ICON: Record<Tone, string> = {
  default: "bg-sand-100 text-sand-600",
  good: "bg-brand-100 text-brand-700",
  warn: "bg-sun-200 text-sand-900",
  danger: "bg-rose-100 text-rose-700",
};

const STAT_COLS: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-3 xl:grid-cols-5",
  6: "sm:grid-cols-3",
};

/** Baris angka ringkas. Jumlah kolom mengikuti jumlah kartu agar tidak ada sel kosong. */
export function StatGrid({ count, children }: { count: 2 | 3 | 4 | 5 | 6; children: ReactNode }) {
  return <div className={`grid grid-cols-2 gap-2.5 sm:gap-3 ${STAT_COLS[count]}`}>{children}</div>;
}

export function Stat({ label, value, note, tone = "default", icon, href, className = "" }: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: Tone;
  icon?: IconName;
  href?: string;
  className?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-bold leading-5 text-sand-600 sm:text-sm">{label}</p>
        {icon && <span className={`hidden h-8 w-8 shrink-0 place-items-center rounded-full min-[420px]:grid ${TONE_ICON[tone]}`}><PageIcon name={icon} className="h-4 w-4" /></span>}
      </div>
      <p className="mt-1.5 break-words text-lg font-extrabold leading-7 tracking-tight tabular-nums text-sand-900 sm:text-2xl sm:leading-8">{value}</p>
      {note && <p className="mt-1 text-xs leading-5 text-sand-500">{note}</p>}
    </>
  );
  const box = `block h-full min-w-0 rounded-2xl border border-sand-200 bg-white p-3.5 shadow-sm sm:p-5 ${className}`;
  return href ? <Link href={href} className={`${box} transition hover:border-brand-300 hover:shadow-md`}>{body}</Link> : <div className={box}>{body}</div>;
}

export type Task = {
  key: string;
  icon: IconName;
  tone?: Tone;
  title: ReactNode;
  description?: ReactNode;
  /** Nominal atau jumlah di sisi kanan. */
  value?: ReactNode;
  /** Kosong bila tidak ada halaman untuk menindaklanjutinya. */
  href?: string;
  cta?: string;
};

/** Daftar hal yang perlu ditindaklanjuti, masing-masing dengan satu tujuan yang jelas. */
export function TaskList({ title, description, tasks, doneTitle, doneDescription }: {
  title: string;
  description?: string;
  tasks: Task[];
  doneTitle: string;
  doneDescription?: string;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-sm">
      <div className="flex items-start justify-between gap-4 border-b border-sand-100 px-4 py-4 sm:px-5">
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-sand-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-sand-500">{description}</p>}
        </div>
        {tasks.length > 0 && <span className="shrink-0 rounded-full bg-sun-200 px-2.5 py-1 text-xs font-extrabold tabular-nums text-sand-900">{tasks.length} hal</span>}
      </div>
      {tasks.length === 0 ? (
        <div className="flex items-center gap-3 px-4 py-5 sm:px-5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700"><PageIcon name="check" /></span>
          <div><p className="text-sm font-bold text-sand-900">{doneTitle}</p>{doneDescription && <p className="text-sm text-sand-500">{doneDescription}</p>}</div>
        </div>
      ) : (
        <ul className="divide-y divide-sand-100">
          {tasks.map((task) => (
            <li key={task.key}>
              <TaskRow href={task.href}>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${TONE_ICON[task.tone ?? "warn"]}`}><PageIcon name={task.icon} /></span>
                <span className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-6">
                  <span className="block min-w-0">
                    <span className="block text-sm font-bold text-sand-900">{task.title}</span>
                    {task.description && <span className="mt-0.5 block text-sm leading-5 text-sand-500">{task.description}</span>}
                  </span>
                  <span className="mt-2 flex shrink-0 items-center gap-4 sm:mt-0">
                    {task.value && <span className="text-sm font-extrabold tabular-nums text-sand-900">{task.value}</span>}
                    {task.href && <span className="inline-flex items-center gap-1 text-sm font-bold text-brand-700 group-hover:text-brand-900">{task.cta}<PageIcon name="arrow" className="h-4 w-4" /></span>}
                  </span>
                </span>
              </TaskRow>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TaskRow({ href, children }: { href?: string; children: ReactNode }) {
  const box = "flex items-start gap-3 px-4 py-4 sm:items-center sm:px-5";
  return href ? <Link href={href} className={`group ${box} transition hover:bg-sand-50`}>{children}</Link> : <div className={box}>{children}</div>;
}

/** Judul bagian di dalam halaman, dengan aksi kecil di kanan. */
export function SectionTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div><h2 className="text-lg font-extrabold tracking-tight text-sand-900">{title}</h2>{description && <p className="mt-0.5 text-sm text-sand-500">{description}</p>}</div>
      {action}
    </div>
  );
}

const NOTICE = {
  default: "border-sand-200 bg-white text-sand-700",
  warn: "border-sun-300 bg-sun-50 text-sand-800",
  danger: "border-rose-200 bg-rose-50 text-rose-900",
};

/** Pemberitahuan singkat di atas isi halaman. */
export function Notice({ tone = "default", children }: { tone?: keyof typeof NOTICE; children: ReactNode }) {
  return <p className={`rounded-2xl border px-4 py-3 text-sm leading-6 ${NOTICE[tone]}`}>{children}</p>;
}

const PILL: Record<Tone | "muted" | "info", string> = {
  default: "bg-sand-100 text-sand-700",
  muted: "bg-sand-100 text-sand-500",
  info: "bg-accent-100 text-accent-800",
  good: "bg-brand-100 text-brand-800",
  warn: "bg-sun-200 text-sand-900",
  danger: "bg-rose-100 text-rose-800",
};

export function Pill({ tone = "default", children }: { tone?: keyof typeof PILL; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold leading-4 ${PILL[tone]}`}>{children}</span>;
}

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: "right";
  /** Kelas tambahan untuk sel di tabel desktop, mis. lebar minimum. */
  className?: string;
  /**
   * Letak di kartu HP: `title` (kiri atas), `aside` (kanan atas), `field`
   * (pasangan label dan nilai), `actions` (baris bawah), `none` (tidak tampil).
   */
  mobile?: "title" | "aside" | "field" | "actions" | "none";
  /** Isi berbeda untuk kartu HP bila perlu. */
  mobileCell?: (row: T) => ReactNode;
  sortKey?: string;
};

/** Tabel di layar lebar, kartu di HP. Tidak pernah digeser ke samping. */
export function DataTable<T>({ rows, columns, rowKey, sort, flagged }: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  sort?: { active: string | null; direction: "asc" | "desc"; onSort: (key: string) => void };
  /** Tandai baris yang perlu perhatian dengan garis di tepi kiri. */
  flagged?: (row: T) => boolean;
}) {
  const title = columns.find((c) => c.mobile === "title") ?? columns[0];
  const by = (slot: Column<T>["mobile"]) => columns.filter((c) => c !== title && (c.mobile ?? "field") === slot);
  const aside = by("aside"), fields = by("field"), actions = by("actions");
  const show = (c: Column<T>, row: T) => (c.mobileCell ?? c.cell)(row);
  return (
    <>
      <ul className="divide-y divide-sand-100 md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className={`px-4 py-4 ${flagged?.(row) ? "border-l-4 border-sun-400 pl-3" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 break-words">{show(title, row)}</div>
              {aside.length > 0 && <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">{aside.map((c) => <div key={c.key}>{show(c, row)}</div>)}</div>}
            </div>
            {fields.length > 0 && (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                {fields.map((c) => <div key={c.key} className="min-w-0"><dt className="text-xs text-sand-500">{c.header}</dt><dd className="mt-0.5 break-words text-sand-800">{show(c, row)}</dd></div>)}
              </dl>
            )}
            {actions.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2">{actions.map((c) => <div key={c.key}>{show(c, row)}</div>)}</div>}
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-sand-200 bg-sand-50 text-left text-xs text-sand-500">
              {columns.map((c) => c.sortKey && sort
                ? <SortableTh key={c.key} label={c.header} sortKey={c.sortKey} activeKey={sort.active} direction={sort.direction} onSort={sort.onSort} className={`whitespace-nowrap px-4 py-3 font-bold first:pl-5 last:pr-5 ${c.align === "right" ? "text-right" : ""}`} />
                : <th key={c.key} scope="col" className={`whitespace-nowrap px-4 py-3 font-bold first:pl-5 last:pr-5 ${c.align === "right" ? "text-right" : ""}`}>{c.mobile === "actions" ? <span className="sr-only">{c.header}</span> : c.header}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {rows.map((row) => (
              <tr key={rowKey(row)} className={`transition hover:bg-sand-50 ${flagged?.(row) ? "shadow-[inset_4px_0_0_0_var(--color-sun-400)]" : ""}`}>
                {columns.map((c) => <td key={c.key} className={`px-4 py-3.5 align-middle text-sand-700 first:pl-5 last:pr-5 ${c.align === "right" ? "text-right tabular-nums" : ""} ${c.className ?? ""}`}>{c.cell(row)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Satu kelompok isian. Judulnya menjelaskan apa yang diisi, bukan nama teknisnya. */
export function FormSection({ title, description, action, children }: { title: string; description?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div><h2 className="text-base font-extrabold text-sand-900">{title}</h2>{description && <p className="mt-0.5 text-sm text-sand-500">{description}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Isian yang jarang dibutuhkan. Memakai <details> supaya nilainya tetap terkirim walau dilipat. */
export function MoreFields({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-2xl border border-sand-200 bg-white shadow-sm">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-bold text-sand-900 sm:px-5 [&::-webkit-details-marker]:hidden">
        {title}
        <PageIcon name="arrow" className="h-4 w-4 rotate-90 text-sand-500 transition group-open:-rotate-90" />
      </summary>
      <div className="px-4 pb-4 sm:px-5 sm:pb-5">{children}</div>
    </details>
  );
}

/** Tombol simpan yang tetap terlihat di HP saat formulirnya panjang. */
export function SaveBar({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-[4.75rem] z-20 flex flex-col gap-2 rounded-2xl border border-sand-200 bg-white/95 p-2.5 shadow-lg backdrop-blur [&_button]:min-h-11 [&_button]:w-full lg:static lg:flex-row lg:items-center lg:justify-end lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none lg:[&_button]:w-auto lg:[&_button]:px-6">
      {note && <p className="px-2 text-center text-sm text-accent-700 lg:px-0">{note}</p>}
      {children}
    </div>
  );
}
