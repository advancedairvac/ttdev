import { redirect } from "next/navigation";

import DepartmentActionForm from "@/components/settings/department-action-form";
import DepartmentRowActions from "@/components/settings/department-row-actions";
import SettingsSubpage from "@/components/settings/settings-subpage";
import DataTable from "@/components/ui/data-table";
import Input from "@/components/ui/input";
import { getAuthenticatedUser } from "@/lib/auth";
import { compareDepartments } from "@/lib/department-order.mjs";
import { prisma } from "@/lib/prisma";

import { createDepartment, deleteDepartment, renameDepartment } from "./actions";

export const metadata = { title: "Departments" };

const columns = [
  { key: "name", label: "Department" },
  {
    key: "actions",
    label: "Actions",
    align: "right",
    width: "1%",
    render: ({ id, name }) => (
      <DepartmentRowActions
        name={name}
        onEdit={renameDepartment.bind(null, id)}
        onDelete={deleteDepartment.bind(null, id)}
      />
    ),
  },
];

export default async function DepartmentsPage() {
  if (!(await getAuthenticatedUser())) redirect("/login");

  const departments = await prisma.department.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="pb-8">
      <SettingsSubpage title={metadata.title} />
      <div className="grid [--page-content-width:48rem] gap-6 viewport-centered lg:w-full">
        <section aria-labelledby="new-department" className="space-y-3">
          <h2 id="new-department" className="text-sm font-bold uppercase tracking-wide">New Department</h2>
          <DepartmentActionForm label="Create" action={createDepartment}>
            <Input id="new-department-name" name="name" label="Department name" className="h-11!" required maxLength={80} />
          </DepartmentActionForm>
        </section>
        <DataTable columns={columns} rows={departments.toSorted(compareDepartments)} label="Departments" emptyMessage="No departments yet." rowClassName="h-11 [&>td]:py-0" />
      </div>
    </div>
  );
}
