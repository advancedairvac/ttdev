import { redirect } from "next/navigation";

import ProfileForm from "@/components/settings/profile-form";
import SettingsSubpage from "@/components/settings/settings-subpage";
import { getAuthenticatedUser } from "@/lib/auth";

export const metadata = { title: "Edit Profile" };

export default async function Page() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  return (
    <>
      <SettingsSubpage title={metadata.title} />
      <ProfileForm initialValues={{ name: user.name, title: user.title ?? "", email: user.email }} />
    </>
  );
}
