"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";
import { Button, IconButton } from "@/components/ui";
import {
  ProductEditor,
  type ProductEditorValues,
  type CampaignDpDefault,
} from "./products/ProductEditor";
import { CatalogProductPicker } from "./products/CatalogProductPicker";
import type { PreorderFormState } from "../actions";

type Vendor = { id: string; nama: string };

export function ProductModal({
  campaignId,
  vendors,
  action,
  initial,
  submitLabel,
  triggerLabel,
  campaignDp,
}: {
  campaignId: string;
  vendors: Vendor[];
  action: (
    prev: PreorderFormState,
    formData: FormData,
  ) => Promise<PreorderFormState>;
  initial?: ProductEditorValues;
  submitLabel: string;
  triggerLabel: string;
  campaignDp?: CampaignDpDefault;
}) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const [mode, setMode] = useState<"baru" | "katalog">("baru");

  function handleSaved() {
    setOpen(false);
    toast.success(initial ? "Perubahan produk tersimpan." : "Produk ditambahkan ke Batch PO.");
  }

  return (
    <>
      {initial ? (
        <IconButton onClick={() => setOpen(true)} title="Edit Produk">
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
          aria-labelledby={`product-modal-${campaignId}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-3xl rounded-2xl bg-cream-soft p-4 text-left shadow-2xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2
                  id={`product-modal-${campaignId}`}
                  className="text-xl font-extrabold text-sand-900"
                >
                  {initial ? "Ubah produk" : "Tambah produk"}
                </h2>
              </div>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
                aria-label="Tutup modal"
              >
                Tutup
              </Button>
            </div>
            {!initial && (
              <div className="mb-5 inline-flex rounded-full border border-sand-200 bg-sand-50 p-1">
                <button
                  type="button"
                  onClick={() => setMode("baru")}
                  className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                    mode === "baru" ? "bg-brand-600 text-white" : "text-sand-500"
                  }`}
                >
                  Produk baru
                </button>
                <button
                  type="button"
                  onClick={() => setMode("katalog")}
                  className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                    mode === "katalog" ? "bg-brand-600 text-white" : "text-sand-500"
                  }`}
                >
                  Dari daftar Produk
                </button>
              </div>
            )}
            {!initial && mode === "katalog" ? (
              <CatalogProductPicker campaignId={campaignId} vendors={vendors} campaignDp={campaignDp} onSaved={handleSaved} />
            ) : (
              <ProductEditor
                action={action}
                initial={initial}
                vendors={vendors}
                campaignId={campaignId}
                submitLabel={submitLabel}
                campaignDp={campaignDp}
                onSaved={handleSaved}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
