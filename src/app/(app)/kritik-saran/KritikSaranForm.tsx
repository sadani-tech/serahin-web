"use client";

import { useActionState, useEffect, useRef } from "react";
import { FormError, Textarea } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { useToast } from "@/components/Toast";
import { submitFeedback } from "./actions";

export function KritikSaranForm() {
  const [state, formAction] = useActionState(submitFeedback, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const toast = useToast();

  useEffect(() => {
    if (state?.success) {
      toast.success("Terima kasih, masukan Anda sudah terkirim.");
      formRef.current?.reset();
    }
  }, [state, toast]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3 rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-6">
      {state?.error && <FormError message={state.error} />}
      <label className="block text-sm font-bold text-sand-700">
        Masukan Anda
        <Textarea
          name="message"
          rows={6}
          required
          minLength={5}
          maxLength={4000}
          placeholder="Sebutkan halamannya, apa yang Anda lakukan, dan apa yang seharusnya terjadi."
          className="mt-1.5 font-normal"
        />
      </label>
      <div className="flex justify-end">
        <SubmitButton loadingText="Mengirim…">Kirim</SubmitButton>
      </div>
    </form>
  );
}
