const freshFor = 15 * 60_000;
const maxEntries = 40;
const entries = new Map();
const derivedEntries = new Map();
const pending = new Map();
const listeners = new Set();
let revision = 0;
let fullDataset = null;
let datasetFetchedAt = 0;

export function subscribeToHours(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  for (const listener of listeners) listener();
}

export function readHours(url) {
  const cached = entries.get(url)?.data;
  if (cached) return cached;
  if (!fullDataset || !url) return null;
  if (derivedEntries.has(url)) return derivedEntries.get(url);
  const result = deriveHours(url);
  if (result !== null) derivedEntries.set(url, result);
  return result;
}

function deriveHours(url) {
  const parsed = new URL(url, window.location.origin);
  const report = parsed.pathname.split("/").at(-1);
  if (report === "technician-hours") {
    const date = parsed.searchParams.get("date");
    return Object.fromEntries(fullDataset.filter((row) => row.date === date).map(({ date: _date, ...row }) => [row.technicianId, row]));
  }
  if (report === "weekly-hours") {
    const start = parsed.searchParams.get("start");
    const end = new Date(`${start}T00:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 4);
    const endKey = end.toISOString().slice(0, 10);
    return fullDataset.filter((row) => row.date >= start && row.date <= endKey)
      .map(({ technicianId, date, hoursProduced }) => ({ technicianId, date, hoursProduced }));
  }
  if (report === "monthly-hours") {
    const start = parsed.searchParams.get("start");
    const from = new Date(`${start}T00:00:00Z`);
    const to = new Date(from);
    to.setUTCMonth(to.getUTCMonth() + 1);
    const endKey = to.toISOString().slice(0, 10);
    const totals = {};
    for (const row of fullDataset.filter((item) => item.date >= start && item.date < endKey)) {
      const values = totals[row.technicianId] ??= [0, 0, 0, 0, 0, 0];
      if (row.hoursProduced != null) { values[0] += row.hoursProduced; values[1] += row.hoursProduced; values[4]++; }
      if (row.hoursWorked != null) { values[2] += row.hoursWorked; values[3] += row.hoursWorked; values[5]++; }
    }
    return Object.fromEntries(Object.entries(totals).map(([id, value]) => [id, [value[0], value[4] ? value[1] / value[4] : null, value[2], value[5] ? value[3] / value[5] : null]]));
  }
  if (report === "trend-events") {
    const kind = parsed.searchParams.get("report");
    const start = parsed.searchParams.get("start");
    const end = parsed.searchParams.get("end");
    const technician = parsed.searchParams.get("technician");
    const department = parsed.searchParams.get("department");
    const metric = { emergency: "emergencyHours", warranty: "warrantyHours", overtime: "overtimeHours" }[kind];
    const technicianDepartment = new Map();
    for (const row of fullDataset) technicianDepartment.set(row.technicianId, row.departmentId ?? null);
    return fullDataset.filter((row) => row.date >= start && row.date <= end &&
      (!technician || row.technicianId === technician) &&
      (!department || technicianDepartment.get(row.technicianId) === department) &&
      (kind === "callouts" ? row.workStatus === "CALLED_OUT" : metric && row[metric] > 0))
      .map((row) => ({ technicianId: row.technicianId, date: row.date, amount: kind === "callouts" ? 1 : row[metric] }));
  }
  return null;
}

export function refreshCachedHours() {
  const now = Date.now();
  if (fullDataset && now - datasetFetchedAt < freshFor) return Promise.resolve(fullDataset);
  if (pending.has("__all-hours-dataset__")) return pending.get("__all-hours-dataset__").promise;
  const controller = new AbortController();
  const promise = fetch("/api/dashboard/hours-dataset", { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60_000)]) })
    .then(async (response) => {
      if (!response.ok) throw new Error("Unable to refresh technician hours.");
      const { entries: data } = await response.json();
      fullDataset = data;
      datasetFetchedAt = Date.now();
      derivedEntries.clear();
      revision++;
      notify();
      return data;
    })
    .finally(() => pending.delete("__all-hours-dataset__"));
  pending.set("__all-hours-dataset__", { controller, promise });
  return promise;
}

export function hoursRevision() {
  return revision;
}

export function invalidateHours(url, technicianId, entry) {
  const daily = readHours(url);
  const date = new URL(url, window.location.origin).searchParams.get("date");
  if (date && fullDataset) {
    const existing = fullDataset.findIndex((row) => row.technicianId === technicianId && row.date === date);
    const updated = { ...entry, technicianId, date, departmentId: fullDataset[existing]?.departmentId ?? null };
    if (existing >= 0) fullDataset[existing] = updated;
    else fullDataset.push(updated);
    derivedEntries.clear();
  }
  revision++;
  entries.clear();
  for (const { controller } of pending.values()) controller.abort();
  pending.clear();
  if (daily) entries.set(url, { data: { ...daily, [technicianId]: entry }, time: 0 });
  notify();
}

export function updateHoursOptimistically(url, technicianId, entry) {
  const previous = readHours(url);
  const date = new URL(url, window.location.origin).searchParams.get("date");
  const previousDatasetRow = date && fullDataset?.find((row) => row.technicianId === technicianId && row.date === date);
  if (date && fullDataset) {
    const existing = fullDataset.findIndex((row) => row.technicianId === technicianId && row.date === date);
    const updated = { ...entry, technicianId, date, departmentId: fullDataset[existing]?.departmentId ?? null };
    if (existing >= 0) fullDataset[existing] = updated;
    else fullDataset.push(updated);
    derivedEntries.clear();
  }
  revision++;
  entries.set(url, { data: { ...(previous ?? {}), [technicianId]: entry }, time: Date.now() });
  notify();
  return () => {
    revision++;
    if (date && fullDataset) {
      const index = fullDataset.findIndex((row) => row.technicianId === technicianId && row.date === date);
      if (previousDatasetRow) fullDataset[index] = previousDatasetRow;
      else if (index >= 0) fullDataset.splice(index, 1);
      derivedEntries.clear();
    }
    if (previous) entries.set(url, { data: previous, time: Date.now() });
    else entries.delete(url);
    notify();
  };
}

export function loadHours(url, force = false) {
  const cached = entries.get(url);
  if (!force && fullDataset) {
    const fromDataset = readHours(url);
    if (fromDataset !== null) return Promise.resolve(fromDataset);
  }
  if (!force && cached && Date.now() - cached.time < freshFor) return Promise.resolve(cached.data);
  const active = pending.get(url);
  if (active) return cached ? Promise.resolve(cached.data) : active.promise;

  if (!force && cached) {
    fetchHours(url, cached).catch(() => {});
    return Promise.resolve(cached.data);
  }

  return fetchHours(url, cached);
}

function fetchHours(url, cached) {
  const controller = new AbortController();
  const promise = fetch(url, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]) })
    .then(async (response) => {
      if (response.status === 401 || response.status === 403) {
        entries.clear();
        notify();
      }
      if (!response.ok) throw new Error("Unable to load hours.");
      const { entries: data } = await response.json();
      if (controller.signal.aborted) return cached?.data ?? null;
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
