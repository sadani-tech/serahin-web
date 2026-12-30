import { NextRequest, NextResponse } from "next/server";
import { ApiError } from "@/lib/api";
import { CATALOG_PAGE_SIZE, toCatalogCards } from "@/lib/catalog-cards";
import { getPublicCatalog, type PublicCatalogFilter } from "@/lib/public-catalog";

/** Muatan berikutnya untuk infinite scroll katalog publik. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const page = Number(params.get("page"));
  if (!Number.isSafeInteger(page) || page < 1)
    return NextResponse.json({ message: "Halaman katalog tidak valid." }, { status: 400 });
  const text = (key: string) => params.get(key) || undefined;
  try {
    const catalog = await getPublicCatalog({
      campaign: text("campaign"),
      seller: text("seller"),
      category: text("category"),
      q: text("q"),
      sort: text("sort") as PublicCatalogFilter["sort"],
      archive: params.get("archive") === "true",
      page,
      limit: CATALOG_PAGE_SIZE,
    });
    return NextResponse.json(toCatalogCards(catalog), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json(
      { message: "Produk berikutnya belum dapat dimuat." },
      { status: error instanceof ApiError ? error.status : 500 },
    );
  }
}
