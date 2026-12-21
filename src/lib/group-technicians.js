import { technicianDepartments } from "@/config/technician-departments.mjs";

const departmentOrder = new Map(technicianDepartments.map(({ id }, index) => [id, index]));

export function groupTechnicians(technicians) {
  const groups = new Map();
  const unassigned = [];

  for (const technician of technicians) {
    const { department } = technician;
    if (!department) {
      unassigned.push(technician);
      continue;
    }
    if (!groups.has(department.id)) groups.set(department.id, { ...department, technicians: [] });
    groups.get(department.id).technicians.push(technician);
  }

  const departments = [...groups.values()].sort((first, second) =>
    (departmentOrder.get(first.id) ?? departmentOrder.size) -
    (departmentOrder.get(second.id) ?? departmentOrder.size) ||
    first.name.localeCompare(second.name),
  );
  if (unassigned.length) departments.push({ id: "unassigned", name: "Unassigned", technicians: unassigned });
  return departments.map((department) => ({
    ...department,
    technicians: department.technicians.toSorted((first, second) =>
      first.name.localeCompare(second.name, undefined, { sensitivity: "base" })),
  }));
}
