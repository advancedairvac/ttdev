import { redirect } from "next/navigation";

import ProfileCard from "@/components/settings/profile-card";
import SettingsCard from "@/components/settings/settings-card";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import PageTagline from "@/components/ui/page-tagline";
import { getAuthenticatedUser } from "@/lib/auth";

export const metadata = { title: "Settings" };

const settings = [
  ["Technicians", "technicians"],
  ["Departments", "departments"],
  ["Reporting", "reporting"],
  ["Cache", "cache"],
  ["Backup and Restore", "backup-restore"],
];

export default async function SettingsPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-full w-full flex-col space-y-5">
      <Breadcrumbs items={[{ label: "Tech Tracker", href: "/dashboard" }]} currentPage="Settings" />

      <section aria-labelledby="profile-heading" className="space-y-4">
        <h1 id="profile-heading" className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
          My Profile
        </h1>
        <ProfileCard user={user} />
      </section>

      <section aria-labelledby="tools-heading" className="space-y-3">
        <h2 id="tools-heading" className="text-lg font-bold uppercase text-black">Management Tools</h2>
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {settings.map(([title, slug]) => (
            <SettingsCard key={slug} title={title} href={`/dashboard/settings/${slug}`} />
          ))}
        </div>
      </section>

      <PageTagline>Iron sharpens iron, as one man sharpens another.</PageTagline>
    </div>
  );
}
