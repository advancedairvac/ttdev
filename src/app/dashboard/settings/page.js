import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { redirect } from "next/navigation";

import ProfileCard from "@/components/settings/profile-card";
import SettingsCard from "@/components/settings/settings-card";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import PageTagline from "@/components/ui/page-tagline";
import { getAuthenticatedUser } from "@/lib/auth";

export const metadata = { title: "Settings" };

const settings = [
  ["User Management", "user-management"],
  ["Departments", "departments"],
  ["Reporting", "reporting"],
  ["Backup and Restore", "backup-restore"],
];

export default async function SettingsPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  return (
    <>
      <Breadcrumbs items={[{ label: "Tech Tracker", href: "/dashboard" }]} currentPage="Settings" />

      <h1 className="sr-only">My Profile</h1>
      <div className="w-full [--page-content-width:42rem] space-y-5 viewport-centered">
        <ProfileCard user={user} />
        {canManageWorkspace(user) && (
          <>
            <hr className="border-0 border-t border-neutral-300" />
            <nav aria-label="Settings tools" className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
              {settings.map(([title, slug]) => (
                <SettingsCard key={slug} title={title} href={`/dashboard/settings/${slug}`} />
              ))}
            </nav>
          </>
        )}
      </div>

      <PageTagline>Iron sharpens iron, as one man sharpens another.</PageTagline>
    </>
  );
}
