"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";
import { useNavLoading } from "@/hooks/useNavLoading";
import { Button, IconButton } from "@/components/ui";
import { ProdukForm, type ProdukFormValues } from "./ProdukForm";
import { createProduk, updateProduk } from "./actions";

export function ProdukModal({
  produkId,
  initial,
  triggerLabel = "+ Produk Baru",
}: {
  /** Diisi untuk mode edit — tanpa ini, modal membuat Produk baru. */
  produkId?: string;
  initial?: ProdukFormValues;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const { navigate } = useNavLoading();
  const action = produkId ? updateProduk.bind(null, produkId) : createProduk;

  function handleSaved() {
    setOpen(false);
    toast.success(produkId ? "Perubahan produk tersimpan." : "Produk ditambahkan.");
    // Produk baru berada di urutan teratas halaman pertama.
    if (!produkId) navigate("/produk");
  }

  return (
    <>
      {initial ? (
        <IconButton onClick={() => setOpen(true)} title="Ubah produk">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
          </svg>
        </IconButton>
      ) : (
        <Button type="button" onClick={() => setOpen(true)}>
          {triggerLabel}
        </Button>
      )}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-sand-900/50 px-4 py-6 backdrop-blur-sm sm:py-10"
          role="dialog"
          aria-modal="true"
          aria-labelledby="produk-modal-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-2xl rounded-2xl bg-cream-soft p-4 text-left shadow-2xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="produk-modal-title" className="text-xl font-extrabold text-sand-900">
                  {initial ? "Ubah produk" : "Tambah produk"}
                </h2>
                <p className="mt-1 text-sm text-sand-500">
                  Produk ini bisa dipakai lagi di Batch PO mana pun.
                </p>
              </div>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} aria-label="Tutup modal">
                Tutup
              </Button>
            </div>
            <ProdukForm action={action} initial={initial} submitLabel={initial ? "Simpan perubahan" : "Simpan produk"} onSaved={handleSaved} />
          </div>
        </div>
      )}
    </>
  );
}
