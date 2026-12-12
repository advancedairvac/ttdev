export function toDateKey(date) {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function datePeriodStart(key, unit) {
  if (!key || unit === "day") return key;
  const date = new Date(key + "T12:00:00");
  if (unit === "month") date.setDate(1);
  if (unit === "week") date.setDate(date.getDate() - (date.getDay() + 6) % 7);
  return toDateKey(date);
}
