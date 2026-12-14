const freshFor = 20_000;
const maxEntries = 40;
const entries = new Map();
const pending = new Map();
const listeners = new Set();
let revision = 0;

export function subscribeToHours(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  for (const listener of listeners) listener();
}

export function readHours(url) {
  return entries.get(url)?.data ?? null;
}

export function hoursRevision() {
  return revision;
}

export function invalidateHours(url, technicianId, entry) {
  const daily = readHours(url);
  revision++;
  entries.clear();
  for (const { controller } of pending.values()) controller.abort();
  pending.clear();
  if (daily) entries.set(url, { data: { ...daily, [technicianId]: entry }, time: 0 });
  notify();
}

export function loadHours(url) {
  const cached = entries.get(url);
  if (cached && Date.now() - cached.time < freshFor) return Promise.resolve(cached.data);
  const active = pending.get(url);
  if (active) return active.promise;

  const controller = new AbortController();
  const promise = fetch(url, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]) })
    .then(async (response) => {
      if (response.status === 401 || response.status === 403) {
        entries.clear();
        notify();
      }
      if (!response.ok) throw new Error("Unable to load hours.");
      const { entries: data } = await response.json();
      if (controller.signal.aborted) return;
      entries.delete(url);
      entries.set(url, { data, time: Date.now() });
      if (entries.size > maxEntries) entries.delete(entries.keys().next().value);
      notify();
      return data;
    })
    .finally(() => {
      if (pending.get(url)?.controller === controller) pending.delete(url);
    });

  pending.set(url, { controller, promise });
  return promise;
}

export function previousPeriod(key, unit) {
  const date = new Date(key + "T00:00:00Z");
  if (unit === "month") date.setUTCMonth(date.getUTCMonth() - 1);
  else date.setUTCDate(date.getUTCDate() - (unit === "week" ? 7 : 1));
  const result = date.toISOString().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(result) && !result.startsWith("0000") ? result : null;
}

export function hoursUrl(report, key) {
  if (!key) return null;
  const param = report === "technician-hours" ? "date" : "start";
  return `/api/dashboard/${report}?${param}=${encodeURIComponent(key)}`;
}
