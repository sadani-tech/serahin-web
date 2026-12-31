"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  FormError,
  Input,
  Select,
  Textarea,
} from "@/components/ui";
import { Pill } from "@/components/page";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { createFaq, updateFaq, deleteFaq, type KontenFormState } from "../actions";

type CampaignOption = { id: string; namaProduk: string };
type Faq = {
  id: string;
  pertanyaan: string;
  jawaban: string;
  urutan: number;
  aktif: boolean;
  campaignId: string | null;
};

export function FaqManager({ faqs, campaigns }: { faqs: Faq[]; campaigns: CampaignOption[] }) {
  // "baru" membuka formulir tambah; selain itu berisi id FAQ yang sedang diubah.
  const [editing, setEditing] = useState<string | null>(null);
  const campaignName = (id: string) => campaigns.find((c) => c.id === id)?.namaProduk ?? "Batch PO";
  const add = <Button type="button" onClick={() => setEditing("baru")}>+ Tambah pertanyaan</Button>;

  return (
    <Card className="overflow-visible">
      <CardHeader title={faqs.length ? `${faqs.length} pertanyaan` : "Pertanyaan"} subtitle="Tampil di halaman Batch PO, sesuai urutannya." action={faqs.length > 0 && editing !== "baru" ? add : undefined} />
      {editing === "baru" && (
        <div className="border-b border-sand-100 bg-cream-soft p-4 sm:p-5">
          <FaqFields action={createFaq} campaigns={campaigns} submitLabel="Simpan pertanyaan" onDone={() => setEditing(null)} onCancel={() => setEditing(null)} />
        </div>
      )}
      {faqs.length === 0 && editing !== "baru" && <EmptyState title="Belum ada pertanyaan" description="Contohnya cara membayar DP atau perkiraan waktu kirim." action={add} />}
      <ul className="divide-y divide-sand-100">
        {faqs.map((faq) => (
          <li key={faq.id} className="px-4 py-4 sm:px-5">
            {editing === faq.id ? (
              <FaqFields action={updateFaq.bind(null, faq.id)} campaigns={campaigns} initial={faq} submitLabel="Simpan perubahan" onDone={() => setEditing(null)} onCancel={() => setEditing(null)} />
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                <div className="min-w-0">
                  <p className="font-bold text-sand-900">{faq.pertanyaan}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-sand-600">{faq.jawaban}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-sand-500">{faq.campaignId ? `Khusus ${campaignName(faq.campaignId)}` : "Semua Batch PO"}{!faq.aktif && <Pill tone="muted">Disembunyikan</Pill>}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button type="button" variant="ghost" onClick={() => setEditing(faq.id)}>Ubah</Button>
                  <DeleteFaqButton id={faq.id} />
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function FaqFields({
  action,
  campaigns,
  initial,
  submitLabel,
  onDone,
  onCancel,
}: {
  action: (prev: KontenFormState, fd: FormData) => Promise<KontenFormState>;
  campaigns: CampaignOption[];
  initial?: Faq;
  submitLabel: string;
  onDone?: () => void;
  onCancel: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    async (prev: KontenFormState, fd: FormData) => {
      const res = await action(prev, fd);
      if (!res?.error) onDone?.();
      return res;
    },
    undefined,
  );
  useOverlayWhilePending(pending);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <FormError message={state.error} />}
      <Field label="Pertanyaan" required>
        <Input
          name="pertanyaan"
          defaultValue={initial?.pertanyaan}
          required
          placeholder="Contoh: Bagaimana cara membayar DP?"
        />
      </Field>
      <Field label="Jawaban" required>
        <Textarea
          name="jawaban"
          defaultValue={initial?.jawaban}
          rows={3}
          required
          placeholder="Tulis jawabannya di sini"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Tampil di">
          <Select
            name="campaignId"
            defaultValue={initial?.campaignId ?? ""}
          >
            <option value="">Semua Batch PO</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.namaProduk}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Urutan" hint="Angka kecil tampil lebih dulu.">
          <Input type="number" name="urutan" min={0} defaultValue={initial?.urutan ?? 0} />
        </Field>
        <label className="flex min-h-11 items-center gap-2.5 text-sm font-semibold text-sand-700 sm:mt-6">
          <input type="checkbox" name="aktif" defaultChecked={initial?.aktif ?? true} className="h-4 w-4 accent-brand-600" />
          Tampilkan ke Buyer
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : submitLabel}</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Batal</Button>
      </div>
    </form>
  );
}

function DeleteFaqButton({ id }: { id: string }) {
  return (
    <form action={deleteFaq.bind(null, id)}>
      <DeleteFaqSubmit />
    </form>
  );
}

function DeleteFaqSubmit() {
  const { pending } = useFormStatus();
  useOverlayWhilePending(pending);
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-9 rounded-full px-3 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
    >
      {pending ? "Menghapus…" : "Hapus"}
    </button>
  );
}
