import Link from "@/components/ui/navigation-link";

const accountDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export default function ProfileCard({ user }) {
  const initials = user.name.trim().split(/\s+/).map((word) => word[0]).slice(0, 2).join("");
  const roleLabel = { ADMIN: "Administrator", DEVELOPER: "Developer", TECHNICIAN: "Technician" }[user.role];

  return (
    <section aria-label="Account profile" className="border border-[#d5d5d5] bg-white p-5 sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div aria-hidden="true" className="grid size-20 shrink-0 place-items-center rounded-full bg-black text-2xl font-bold uppercase text-white">
          {initials || "U"}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-xl font-extrabold uppercase tracking-tight text-black sm:text-2xl">
            {user.name}
          </h2>
          <p className="mt-1 text-sm text-neutral-600">{user.title || roleLabel}</p>
          <p className="mt-2 break-words text-sm text-neutral-600">{user.email}</p>
        </div>
        <Link
          href="/dashboard/settings/profile/edit"
          className="self-start border border-black bg-white px-5 py-3 text-xs font-bold uppercase tracking-wide text-black transition-colors hover:bg-black hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black sm:self-center"
        >
          Edit Profile
        </Link>
      </div>

      <dl className="mt-5 grid gap-4 border-t border-[#d5d5d5] pt-5 text-sm sm:grid-cols-3">
        {[
          ["Title", user.title || "Not set"],
          ["Role", roleLabel],
          ["Department", user.department?.name ?? "Unassigned"],
          ["Username", user.username ?? "Not set"],
          ["Account status", user.status === "ACTIVE" ? "Active" : user.status],
          ["Account created", accountDate.format(user.createdAt)],
          ["Last updated", accountDate.format(user.updatedAt)],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-semibold uppercase text-neutral-600">{label}</dt>
            <dd className="mt-1 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
