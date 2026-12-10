"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const emptyErrors = [];
let errors = emptyErrors;
let nextErrorId = 0;
const listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function BrowserErrorMonitor() {
  useEffect(() => {
    function record(type, line = null) {
      errors = [{
        id: ++nextErrorId,
        time: new Date().toLocaleTimeString(),
        route: window.location.pathname,
        type,
        line,
      }, ...errors].slice(0, 25);
      listeners.forEach((listener) => listener());
    }

    function onError(event) {
      record(event instanceof ErrorEvent ? "JavaScript error" : "Resource load failure", event.lineno);
    }

    function onRejection() {
      record("Unhandled promise rejection");
    }

    window.addEventListener("error", onError, true);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError, true);
      window.removeEventListener("unhandledrejection", onRejection);
      errors = emptyErrors;
      listeners.forEach((listener) => listener());
    };
  }, []);

  return null;
}

function timing(value) {
  return value > 0 ? Math.round(value) + " ms" : "Unavailable";
}

export default function BrowserDiagnostics() {
  const [metrics, setMetrics] = useState(null);
  const browserErrors = useSyncExternalStore(subscribe, () => errors, () => emptyErrors);

  useEffect(() => {
    function sample() {
      const navigation = performance.getEntriesByType("navigation")[0];
      const paint = performance.getEntriesByName("first-contentful-paint")[0];

      setMetrics({
        firstByte: timing(navigation?.responseStart),
        firstPaint: timing(paint?.startTime),
        pageLoad: timing(navigation?.loadEventEnd),
        resources: performance.getEntriesByType("resource").length,
      });
    }

    const timer = window.setTimeout(sample, 0);
    window.addEventListener("pageshow", sample);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", sample);
    };
  }, []);

  return (
    <>
      <section className="border border-neutral-200 p-4" aria-labelledby="browser-performance">
        <h2 id="browser-performance" className="font-semibold">Browser performance</h2>
        <p className="mt-1 text-sm text-neutral-600">Document load for this tab.</p>
        {metrics ? (
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div><dt>Time to first byte</dt><dd className="font-semibold">{metrics.firstByte}</dd></div>
            <div><dt>First contentful paint</dt><dd className="font-semibold">{metrics.firstPaint}</dd></div>
            <div><dt>Page load</dt><dd className="font-semibold">{metrics.pageLoad}</dd></div>
            <div><dt>Recorded resources</dt><dd className="font-semibold">{metrics.resources}</dd></div>
          </dl>
        ) : <p className="mt-3 text-sm">Reading browser timings…</p>}
      </section>

      <section className="border border-neutral-200 p-4" aria-labelledby="browser-errors">
        <h2 id="browser-errors" className="font-semibold">Browser errors</h2>
        <p className="mt-1 text-sm text-neutral-600">Up to 25 events from this tab since the dashboard loaded.</p>
        {browserErrors.length ? (
          <ul className="mt-3 divide-y divide-neutral-200 text-sm">
            {browserErrors.map((error) => (
              <li key={error.id} className="break-words py-2">
                <strong>{error.type}</strong> · {error.time} · {error.route}
                {error.line ? " · Line " + error.line : ""}
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm">No browser errors captured.</p>}
      </section>
    </>
  );
}
