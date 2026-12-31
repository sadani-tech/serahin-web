"use client";

import { useEffect, useRef, useState } from "react";
import { Field, Input } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { prepareUpload, setInputFile } from "@/lib/upload";

// Field unggah berkas dengan pratinjau gambar / label PDF. Foto dikompres di
// perangkat; form tertahan sampai file siap.

const DEFAULT_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

export function FileUploadField({
  name,
  label = "Bukti pembayaran",
  hint = "Foto (otomatis dikompres) atau PDF maksimal 4 MB.",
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

  const clear = () => {
    selection.current += 1;
    setPreparing(false);
    inputRef.current?.setCustomValidity("");
    setPreview(null);
    setFileName("");
  };
  const reset = () => {
    if (inputRef.current) inputRef.current.value = "";
    clear();
  };

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // Form yang dikosongkan setelah terkirim ikut membuang pratinjaunya.
  useEffect(() => {
    const form = inputRef.current?.form;
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const picked = input.files?.[0];
    if (!picked) return reset();
    clear();
    const current = selection.current;
    setPreparing(true);
    input.setCustomValidity("Tunggu sebentar, file sedang disiapkan.");
    const { file, error } = await prepareUpload(picked);
    if (current !== selection.current) return;
    if (error !== undefined) {
      toast.warning(error, { title: "File belum bisa dipakai" });
      return reset();
    }
    setInputFile(input, file);
    input.setCustomValidity("");
    setPreparing(false);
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
      />
      {preparing && <p className="mt-2 text-xs text-sand-500" role="status">Menyiapkan file…</p>}
      {fileName ? (
        <div className="mt-2 space-y-1">
          {preview && !isPdf ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt={`Pratinjau ${label}`}
              className="max-h-48 rounded-lg border border-sand-200"
            />
          ) : (
            <div className="rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-sm text-sand-700">
              {fileName}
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
