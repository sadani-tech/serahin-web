"use client";

import type { ComponentProps, ReactNode } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { useApiTransition } from "@/hooks/useNavLoading";
import type { ActionResult } from "@/lib/action-result";

/**
 * Form aksi satu tombol (hapus, arsipkan, tampilkan). Hasilnya selalu
 * diberitahukan lewat toast; `confirm` menanyakan dulu sebelum berjalan.
 */
export function ActionForm({ action, success, confirm: question, children, ...props }: Omit<ComponentProps<"form">, "action" | "onSubmit"> & {
  action: (formData: FormData) => Promise<ActionResult | void>;
  success: string;
  confirm?: { title: string; description?: string; confirmLabel: string };
  children: ReactNode;
}) {
  const { confirm } = useConfirm();
  const toast = useToast();
  const { pending, run } = useApiTransition();
  return (
    <form
      {...props}
      aria-busy={pending}
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (pending || (question && !(await confirm(question)))) return;
        run(async () => {
          const result = await action(data);
          if (result?.error) toast.error(result.error);
          else toast.success(success);
        });
      }}
    >
      <fieldset disabled={pending} className="contents">{children}</fieldset>
    </form>
  );
}
