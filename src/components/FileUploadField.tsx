"use client";

import { useRef, useState } from "react";
import { Field, Input } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { prepareProofFile, PROOF_MAX_MB, UPLOAD_TOO_LARGE_MESSAGE, UPLOAD_UNREADABLE_MESSAGE } from "@/lib/upload";

// Field upload berkas dengan pratinjau gambar / label PDF + validasi ukuran.
// Gambar besar dikecilkan di perangkat; form tertahan sampai file siap.
// Dipakai untuk unggah bukti pembayaran di formulir pemesanan.

const DEFAULT_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

export function FileUploadField({
  name,
  label = "Bukti pembayaran",
  hint = "JPG, PNG, WEBP, atau PDF (maks 4MB)",
  required = false,
  disabled = false,
  accept = DEFAULT_ACCEPT,
}: {
  name: string;
  label?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  accept?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [preparing, setPreparing] = useState(false);
  const selection = useRef(0);
  const toast = useToast();

  const reset = () => {
    selection.current += 1;
    setPreparing(false);
    inputRef.current?.setCustomValidity("");
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setFileName("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const picked = input.files?.[0];
    if (!picked) {
      reset();
      return;
    }
    const current = ++selection.current;
    setPreparing(true);
    input.setCustomValidity("Tunggu sebentar, file sedang disiapkan.");
    let file: File;
    try {
      file = await prepareProofFile(picked);
    } catch {
      if (current !== selection.current) return;
      toast.warning(UPLOAD_UNREADABLE_MESSAGE, { title: "File tidak terbaca" });
      reset();
      return;
    }
    if (current !== selection.current) return;
    if (file.size > PROOF_MAX_MB * 1024 * 1024) {
      toast.warning(UPLOAD_TOO_LARGE_MESSAGE, { title: "File terlalu besar" });
      reset();
      return;
    }
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.setCustomValidity("");
    setPreparing(false);
    if (preview) URL.revokeObjectURL(preview);
    setFileName(file.name);
    setPreview(file.type === "application/pdf" ? null : URL.createObjectURL(file));
  };

  const isPdf = fileName.toLowerCase().endsWith(".pdf");

  return (
    <Field label={label} hint={hint} required={required}>
      <Input
        ref={inputRef}
        name={name}
        type="file"
        accept={accept}
        required={required}
        disabled={disabled}
        onChange={handleChange}
        className="file:mr-3 file:rounded-md file:border-0 file:bg-sand-100 file:px-3 file:py-1 file:text-sm"
      />
      {preparing && <p className="mt-2 text-xs text-sand-500" role="status">Menyiapkan file…</p>}
      {fileName ? (
        <div className="mt-2 space-y-1">
          {preview && !isPdf ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Pratinjau bukti pembayaran"
              className="max-h-48 rounded-lg border border-sand-200"
            />
          ) : (
            <div className="rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-sm text-sand-700">
              📄 {fileName}
            </div>
          )}
          {!disabled && (
            <button
              type="button"
              onClick={reset}
              className="text-xs text-rose-600 hover:text-rose-700"
            >
              Hapus
            </button>
          )}
        </div>
      ) : null}
    </Field>
  );
}
