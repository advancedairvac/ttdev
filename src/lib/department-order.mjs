const departmentOrder = ["service", "install", "automotive", "hvac-r"];

function departmentKey(department) {
  const normalize = (value) => String(value ?? "").toLowerCase().trim()
    .replace(/\s+(?:dept\.?|department)$/, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const name = normalize(department.name);
  return departmentOrder.includes(name) ? name : normalize(department.id);
}

export function compareDepartments(first, second) {
  const rank = (department) => {
    const index = departmentOrder.indexOf(departmentKey(department));
    return index < 0 ? departmentOrder.length : index;
  };
  return rank(first) - rank(second) || first.name.localeCompare(second.name);
}
