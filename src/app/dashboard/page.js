import { redirect } from "next/navigation";

import TechnicianCard from "@/components/dashboard/technician-card";
import TotalsAccordion from "@/components/dashboard/totals-accordion";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import DateNavigation from "@/components/ui/date-navigation";

import PageTagline from "@/components/ui/page-tagline";
import { technicianDepartments } from "@/config/technician-departments.mjs";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Dashboard" };

const seededTechnicians = technicianDepartments.flatMap(({ technicians }) => technicians);
const technicianTitles = new Map(seededTechnicians.map(({ username, title }) => [username, title]));
const departmentOrder = new Map(technicianDepartments.map(({ id }, index) => [id, index]));
const technicianOrder = new Map(seededTechnicians.map(({ username }, index) => [username, index]));

export default async function DashboardPage() {
  if (!(await getAuthenticatedUser())) redirect("/login");

  const [departments, unassigned] = await Promise.all([
    prisma.department.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        users: {
          where: { role: "TECHNICIAN", status: "ACTIVE" },
          orderBy: { name: "asc" },
          select: { id: true, name: true, username: true },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: "TECHNICIAN", status: "ACTIVE", departmentId: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true, username: true },
    }),
  ]);
  const groups = departments.filter(({ users }) => users.length).sort((first, second) =>
    (departmentOrder.get(first.id) ?? departmentOrder.size) - (departmentOrder.get(second.id) ?? departmentOrder.size),
  );
  if (unassigned.length) groups.push({ id: "unassigned", name: "Unassigned", users: unassigned });

  return (
    <>
      <Breadcrumbs
        items={[{ label: "Tech Tracker", href: "/dashboard" }]}
        currentPage="Dashboard"
      />
      <h1 className="sr-only">Dashboard</h1>
      <div className="flex w-full flex-col gap-3 lg:w-1/2 lg:pr-1.5">
        <DateNavigation />
        <TotalsAccordion />

        {groups.map(({ id, name, users }) => (
          <section key={id} aria-labelledby={id + "-heading"} className="mt-7">
            <h2 id={id + "-heading"} className="mb-4 px-4 text-sm font-semibold uppercase sm:text-base">
              {id === "unassigned" || /\b(?:Dept\.?|Department)$/i.test(name) ? name : name + " Dept."}
            </h2>
            <ul className="grid gap-2">
              {users.toSorted((first, second) =>
                (technicianOrder.get(first.username) ?? technicianOrder.size) -
                (technicianOrder.get(second.username) ?? technicianOrder.size),
              ).map((technician) => (
                <li key={technician.id}>
                  <TechnicianCard technician={{ ...technician, title: technicianTitles.get(technician.username) }} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <PageTagline>He that riseth late, must trot all day, and shall scarce overtake his business by night.</PageTagline>
    </>
  );
}
