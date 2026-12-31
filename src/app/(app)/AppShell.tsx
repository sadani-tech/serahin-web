"use client";

import { useState } from "react";
import {
  BottomNav,
  DashboardSidebar,
  MobileDrawer,
  MobileMenuButton,
  type NavUser,
} from "@/components/nav";
import { SerahinLogo } from "@/components/brand";
import { ProfileMenu } from "@/components/ProfileMenu";
import { SellerAssistantWidget } from "@/components/SellerAssistantWidget";
import { NavLoadingProvider } from "@/hooks/useNavLoading";

export function AppShell({ children, user }: { children: React.ReactNode; user: NavUser }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dashboardRole = user?.role === "SELLER" ? "SELLER" : "ADMIN";

  return (
    <NavLoadingProvider>
      <div className="flex min-h-screen bg-cream-soft">
        <DashboardSidebar role={dashboardRole} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 border-b border-sand-200 bg-white/90 backdrop-blur-md">
            <div aria-hidden="true" className="bg-serahin-ribbon h-1 w-full lg:hidden" />
            <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
              <div className="flex items-center gap-3 lg:hidden">
                <MobileMenuButton open={drawerOpen} onClick={() => setDrawerOpen((open) => !open)} />
                <SerahinLogo href={dashboardRole === "SELLER" ? "/seller/dashboard" : "/dashboard"} size="sm" />
              </div>
              <p className="hidden rounded-full bg-sun-100 px-3 py-1.5 text-xs font-extrabold text-brand-800 lg:block">
                {dashboardRole === "SELLER" ? "Panel Seller" : "Panel Admin"}
              </p>
              <div className="flex items-center gap-2">
                {dashboardRole === "SELLER" && <SellerAssistantWidget />}
                {user && <ProfileMenu user={{ name: user.name, email: user.email, role: dashboardRole }} />}
              </div>
            </div>
          </header>

          <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} user={user} />

          <main className="dashboard-main mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:py-8 lg:pb-12">
            {children}
          </main>

          <BottomNav role={dashboardRole} />
        </div>
      </div>
    </NavLoadingProvider>
  );
}
