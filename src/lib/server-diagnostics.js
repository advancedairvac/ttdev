const errorBufferKey = Symbol.for("tech-tracker.server-errors");
const serverErrors = (globalThis[errorBufferKey] ??= []);

export function recordServerError(route, type, digest) {
  serverErrors.unshift({
    id: crypto.randomUUID(),
    time: new Date().toISOString(),
    route,
    type,
    digest: typeof digest === "string" && /^\d{1,20}$/.test(digest) ? digest : null,
  });
  if (serverErrors.length > 25) serverErrors.pop();
}

export function getServerErrors() {
  return [...serverErrors];
}
