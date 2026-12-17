import Breadcrumbs from "@/components/ui/breadcrumbs";
import TrendDateFilter from "@/components/trend/trend-date-filter";

import { prisma } from "@/lib/prisma";

export const metadata = { title: "Trend" };

async function loadTechnicians() {
  return prisma.user.findMany({
    where: { role: { in: ["TECHNICIAN", "ADMIN"] }, status: "ACTIVE", OR: [{ role: "TECHNICIAN" }, { departmentId: { not: null } }] },
    orderBy: { name: "asc" },
    select: { id: true, name: true, department: { select: { id: true, name: true } } },
  });
}

export default function TrendPage() {
  const techniciansPromise = loadTechnicians();
  return (
    <>
      <Breadcrumbs items={[{ label: "Tech Tracker", href: "/dashboard" }]} currentPage="Trend" />
      <h1 className="sr-only">Trend</h1>
      <TrendDateFilter techniciansPromise={techniciansPromise} />
    </>
  );
}
