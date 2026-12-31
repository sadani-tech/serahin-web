import type { ReactNode } from "react";
import { SerahinLogo } from "@/components/brand";

/**
 * Kerangka halaman status (404 dan error) untuk not-found.tsx, error.tsx, dan
 * global-error.tsx. Hanya memakai utility Tailwind dari globals.css karena
 * global-error menggantikan root layout beserta stylesheet lainnya.
 */
export function StatusPage({
  code,
  title,
  description,
  actions,
  footnote,
}: {
  code?: string;
  title: string;
  description: string;
  actions?: ReactNode;
  footnote?: ReactNode;
}) {
  return (
    <main className="dashboard-main flex min-h-screen flex-col items-center justify-center bg-cream-soft px-4 py-10">
      <SerahinLogo href="/" size="sm" />
      <div className="mt-6 w-full max-w-md rounded-3xl border border-sand-200 bg-gradient-to-br from-brand-50 via-white to-sun-50 p-6 text-center shadow-sm sm:p-10">
        {code && <p className="font-head text-5xl font-bold text-brand-600">{code}</p>}
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-sand-900">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-sand-600">{description}</p>
        {actions && <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">{actions}</div>}
      </div>
      {footnote && <p className="mt-5 text-center text-sm text-sand-500">{footnote}</p>}
    </main>
  );
}
