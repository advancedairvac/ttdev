export const hourRows = [
  ["hoursProduced", "Hours produced"],
  ["hoursWorked", "Hours worked"],
  ["emergencyHours", "Emergency hours"],
  ["warrantyHours", "Warranty hours"],
  ["overtimeHours", "Overtime hours"],
];

const compactHours = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function formatHours(value, formatter = compactHours) {
  return Number.isFinite(value) ? formatter.format(value) : "—";
}

export function getEfficiency(hoursProduced, hoursWorked) {
  return Number.isFinite(hoursProduced) && Number.isFinite(hoursWorked) && hoursWorked > 0
    ? (hoursProduced / hoursWorked) * 100
    : null;
}
