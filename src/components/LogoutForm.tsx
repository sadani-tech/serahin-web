"use client";

import { ActionButton } from "@/components/SubmitButton";
import { logoutAction } from "@/lib/auth-actions";
import { dropPush } from "@/lib/push";

/** Keluar dari akun. Notifikasi chat di perangkat ini ikut berhenti. */
export function LogoutForm({ className = "", buttonClassName, role }: { className?: string; buttonClassName: string; role?: string }) {
  async function logout() {
    await dropPush();
    await logoutAction();
  }
  return <form action={logout} className={className}><ActionButton role={role} className={buttonClassName}>Keluar</ActionButton></form>;
}
