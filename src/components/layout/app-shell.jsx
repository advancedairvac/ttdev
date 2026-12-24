"use client";

import { useCallback, useEffect, useState } from "react";

import AppHeader from "@/components/layout/app-header";
import AppSidebar from "@/components/layout/app-sidebar";
import MobileNavigation from "@/components/layout/mobile-navigation";
import AppFooter from "@/components/layout/app-footer";

import { PageTaglineDisplay, PageTaglineProvider } from "@/components/ui/page-tagline";
import { refreshCachedHours } from "@/lib/hours/client-cache";

export default function AppShell({ children, user }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tagline, setTagline] = useState(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    refreshCachedHours().catch(() => {});
    const timer = window.setInterval(() => refreshCachedHours().catch(() => {}), 15 * 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshCachedHours().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <div className="dashboard-shell flex min-h-screen w-full bg-white text-neutral-950">
      <AppSidebar user={user} />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col pt-16 md:pt-0">
        <AppHeader
          user={user}
          onMenuClick={() => setMenuOpen((open) => !open)}
          menuOpen={menuOpen}
        />

        <PageTaglineProvider value={{ tagline, setTagline }}>
          <main className="flex w-full min-w-0 max-w-full flex-1 flex-col bg-white px-5 pt-4 lg:px-23 lg:pt-10">
            {children}
          </main>

          <div className="px-5 lg:px-23">
            <PageTaglineDisplay />
          </div>
        </PageTaglineProvider>

        <AppFooter />
      </div>

      <MobileNavigation open={menuOpen} onClose={closeMenu} user={user} />
    </div>
  );
}
