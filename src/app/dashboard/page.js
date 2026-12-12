import { redirect } from "next/navigation";

import DashboardHours from "@/components/dashboard/dashboard-hours";
import Breadcrumbs from "@/components/ui/breadcrumbs";

import PageTagline from "@/components/ui/page-tagline";
import { technicianDepartments } from "@/config/technician-departments.mjs";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Dashboard" };

const seededTechnicians = technicianDepartments.flatMap(({ technicians }) => technicians);
const departmentOrder = new Map(technicianDepartments.map(({ id }, index) => [id, index]));
const technicianOrder = new Map(seededTechnicians.map(({ username }, index) => [username, index]));

async function loadGroups() {
  const [departments, unassigned] = await Promise.all([
    prisma.department.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        users: {
          where: { role: "TECHNICIAN", status: "ACTIVE" },
          orderBy: { name: "asc" },
          select: { id: true, name: true, username: true, title: true },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: "TECHNICIAN", status: "ACTIVE", departmentId: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true, username: true, title: true },
    }),
  ]);
  const groups = departments.filter(({ users }) => users.length).sort((first, second) =>
    (departmentOrder.get(first.id) ?? departmentOrder.size) - (departmentOrder.get(second.id) ?? departmentOrder.size),
  );
  if (unassigned.length) groups.push({ id: "unassigned", name: "Unassigned", users: unassigned });
  return groups.map(({ users, ...department }) => ({
    ...department,
    users: users.toSorted((first, second) =>
      (technicianOrder.get(first.username) ?? technicianOrder.size) -
      (technicianOrder.get(second.username) ?? technicianOrder.size),
    ),
  }));
}

export default async function DashboardPage() {
  if (!(await getAuthenticatedUser())) redirect("/login");

  const groupsPromise = loadGroups();

  return (
    <>
      <Breadcrumbs
        items={[{ label: "Tech Tracker", href: "/dashboard" }]}
        currentPage="Dashboard"
      />
      <h1 className="sr-only">Dashboard</h1>
      <DashboardHours groupsPromise={groupsPromise} />
      <PageTagline>He that riseth late, must trot all day, and shall scarce overtake his business by night.</PageTagline>
    </>
  );
}
