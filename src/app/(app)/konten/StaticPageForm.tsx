"use client";

import { useActionState } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import {
  Button,
  Card,
  Field,
  FormError,
  Input,
  Select,
} from "@/components/ui";
import { RichTextEditor } from "@/components/RichTextEditor";
import type { KontenFormState } from "./actions";

export function StaticPageForm({
  action,
  initial,
  submitLabel,
}: {
  action: (
    prev: KontenFormState,
    formData: FormData,
  ) => Promise<KontenFormState>;
  initial?: {
    judul?: string;
    slug?: string;
    konten?: string;
    status?: "DRAFT" | "PUBLISH";
    urutan?: number;
  };
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  useOverlayWhilePending(pending);

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && <FormError message={state.error} />}
      <Card className="space-y-4 overflow-visible p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Judul halaman" required>
            <Input
              name="judul"
              defaultValue={initial?.judul}
              required
              placeholder="Contoh: Syarat dan Ketentuan"
            />
          </Field>
          <Field
            label="Alamat halaman"
            hint="Kosongkan supaya dibuat otomatis dari judul."
          >
            <Input
              name="slug"
              defaultValue={initial?.slug}
              placeholder="syarat-ketentuan"
            />
          </Field>
          <Field label="Status">
            <Select name="status" defaultValue={initial?.status ?? "DRAFT"}>
              <option value="DRAFT">Draf, belum tampil</option>
              <option value="PUBLISH">Tampil di bagian bawah situs</option>
            </Select>
          </Field>
          <Field label="Urutan tampil" hint="Angka kecil tampil lebih dulu.">
            <Input
              type="number"
              name="urutan"
              min={0}
              defaultValue={initial?.urutan ?? 0}
            />
          </Field>
        </div>

        <Field label="Isi halaman" required>
          <RichTextEditor
            name="konten"
            defaultValue={initial?.konten ?? ""}
            placeholder="Tulis isi halaman di sini…"
          />
        </Field>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
