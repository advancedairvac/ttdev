export function readTechnicianFields(formData, { requireEmail = true } = {}) {
  const name = String(formData.get("name") ?? "").trim().slice(0, 101);
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 255);
  const title = String(formData.get("title") ?? "").trim().slice(0, 101);
  const errors = {};

  if (!name || name.length > 100) errors.name = "Enter a name with up to 100 characters.";
  if (title.length > 100) errors.title = "Enter a title with up to 100 characters.";
  if (requireEmail && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    errors.email = "Enter a valid email address.";
  }

  return { values: { name, title, email }, errors };
}
