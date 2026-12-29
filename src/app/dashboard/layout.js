import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { redirect } from "next/navigation";

import { BrowserErrorMonitor } from "@/components/dev/browser-diagnostics";
import AppShell from "@/components/layout/app-shell";
import { getAuthenticatedUser } from "@/lib/auth";

export default async function DashboardLayout({ children }) {
  const user = await getAuthenticatedUser();

  if (!user) redirect("/login");

  const canViewDiagnostics = user.role === "DEVELOPER";

  return (
    <AppShell user={{ name: user.name, canManageTechnicians: canManageWorkspace(user), canViewDiagnostics }}>
      {canViewDiagnostics && <BrowserErrorMonitor />}
      {children}
    </AppShell>
  );
}
