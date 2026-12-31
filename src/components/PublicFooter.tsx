import Link from "next/link";
import { getFooterPages } from "@/lib/cms";
import { SerahinLogo } from "@/components/brand";
import { publicSite, requiredLegalLinks } from "@/lib/public-site";

/** Footer publik dengan tautan legal stabil serta halaman CMS tambahan. */
export async function PublicFooter() {
  const pages = await getFooterPages().catch(() => []);
  const reserved = new Set([
    "about",
    "contact",
    "terms",
    "refund-policy",
    "privacy",
    "data-deletion",
  ]);

  const links = [...requiredLegalLinks, ...pages.filter((page) => !reserved.has(page.slug)).map((page) => ({ href: `/halaman/${page.slug}`, label: page.judul }))];

  return (
    <footer className="mt-10 border-t border-sand-200 bg-white py-8 text-sm text-sand-500">
      <div className="mx-auto max-w-6xl space-y-5 px-4 sm:px-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <SerahinLogo href="/" size="sm" />
            <p className="mt-2 leading-6">Pesan hari ini, terima dengan hati.</p>
          </div>
          <nav aria-label="Informasi dan kebijakan" className="flex max-w-xl flex-wrap gap-x-5 gap-y-1 md:justify-end">
            {links.map((link) => <Link key={link.href} href={link.href} className="inline-flex min-h-9 items-center font-semibold text-sand-600 hover:text-brand-700 hover:underline">{link.label}</Link>)}
          </nav>
        </div>
        <p className="border-t border-sand-100 pt-5 leading-6">
          © {new Date().getFullYear()} {publicSite.legalName}. Butuh bantuan? <a className="font-semibold text-sand-600 hover:text-brand-700 hover:underline" href={`mailto:${publicSite.email}`}>{publicSite.email}</a>
        </p>
      </div>
    </footer>
  );
}
