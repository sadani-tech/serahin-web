import { ApiError } from "@/lib/api";

export type ActionResult = { error?: string };

/** Jalankan panggilan API di Server Action; kegagalan menjadi pesan, bukan halaman error. */
export async function attempt(run: () => Promise<unknown>, fallback: string): Promise<ActionResult> {
  try {
    await run();
    return {};
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : fallback };
  }
}

/** Alamat daftar dari `ReturnToList`; hanya diterima bila masih halaman `list`. */
export function returnPath(formData: FormData, list: string): string {
  const value = String(formData.get("returnTo") ?? "");
  const pathname = list.split("?")[0];
  return value === pathname || value.startsWith(`${pathname}?`) ? value : list;
}
