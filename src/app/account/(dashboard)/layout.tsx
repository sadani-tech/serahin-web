import type { ReactNode } from "react";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";

/** Dashboard Buyer. Di HP, navigasinya ada di bilah bawah (BuyerBottomNav). */
export default function AccountDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <BuyerHeader />
      <div className="dashboard-main min-h-full flex-1 bg-cream-soft">{children}</div>
    </>
  );
}
