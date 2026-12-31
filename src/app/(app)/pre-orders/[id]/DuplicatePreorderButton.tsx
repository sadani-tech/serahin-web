"use client";

import { useActionState } from "react";
import { duplicatePreorder } from "../actions";
import { ToastFeedback } from "@/components/Toast";

export function DuplicatePreorderButton({ campaignId }: { campaignId: string }) {
  const [state, formAction, pending] = useActionState(duplicatePreorder.bind(null, campaignId), undefined);
  return (
    <form action={formAction}>
      <button disabled={pending}>{pending ? "Menduplikasi…" : "Duplikasi Batch PO"}</button>
      <ToastFeedback error={state?.error} />
    </form>
  );
}
