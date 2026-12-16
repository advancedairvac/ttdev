import Link from "@/components/ui/navigation-link";
import { redirect } from "next/navigation";

import SettingsSubpage from "@/components/settings/settings-subpage";
import TechnicianStatusFilter from "@/components/settings/technician-status-filter";
import DataTable from "@/components/ui/data-table";
import { getAuthenticatedUser } from "@/lib/auth";
import { groupTechnicians } from "@/lib/group-technicians";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Technicians" };

const statuses = new Map([
  ["ACTIVE", "Active"],
  ["INVITED", "Invited"],
  ["LEAVE", "Leave"],
  ["TERMINATED", "Terminated"],
  ["ALL", "All statuses"],
]);
const columns = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "role", label: "Role", render: ({ role }) => role === "ADMIN" ? "Admin" : "Technician" },
  {
    key: "actions",
    label: "Actions",
    align: "right",
    render: ({ id, name }) => (
      <Link
        href={`/dashboard/settings/technicians/${encodeURIComponent(id)}/edit`}
        prefetch={false}
        aria-label={`Edit ${name}`}
        className="inline-flex items-center justify-center border border-neutral-300 px-2 text-xs font-semibold text-black hover:border-black hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black"
      >
        Edit
      </Link>
    ),
  },
];

export default async function TechniciansPage({ searchParams }) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  const { status } = await searchParams;
  const selectedStatus = statuses.has(status) ? status : "ACTIVE";
  const technicians = await prisma.user.findMany({
    where: {
      role: { in: user.role === "ADMIN" ? ["TECHNICIAN", "ADMIN"] : ["TECHNICIAN"] },
      ...(selectedStatus === "ALL" ? {} : { status: selectedStatus }),
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      department: { select: { id: true, name: true } },
    },
  });
  const groups = groupTechnicians(technicians);

  return (
    <div className="pb-8">
      <SettingsSubpage title={metadata.title} />
      <div className="flex w-full min-w-0 max-w-[48rem] flex-col gap-3 lg:mx-auto">
        <div className="w-full max-w-[42rem]">
          <TechnicianStatusFilter value={selectedStatus} options={[...statuses]} />
        </div>
        {groups.map(({ id, name, technicians: members }) => {
          const heading = id === "unassigned" || /\b(?:dept\.?|department)$/i.test(name) ? name : `${name} Dept.`;
          return (
            <section key={id} className="mt-5 min-w-0 border-b border-neutral-200 pb-5 last:border-b-0">
              <h2 className="mb-4 px-3 text-lg font-semibold uppercase">{heading}</h2>
              <DataTable columns={columns} rows={members} label={`${heading} technicians`} compact />
            </section>
          );
        })}
        {!groups.length && <DataTable columns={columns} rows={[]} label="Technicians" emptyMessage="No accounts match this status." compact />}
      </div>
    </div>
  );
}
