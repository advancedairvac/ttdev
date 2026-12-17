import { redirect } from "next/navigation";

import BrowserDiagnostics from "@/components/dev/browser-diagnostics";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerErrors, recordServerError } from "@/lib/server-diagnostics";

export const metadata = { title: "Diagnostics" };

async function measureDatabase() {
  let database = "Unavailable";
  const started = performance.now();

  try {
    await prisma.$queryRaw`SELECT 1`;
    database = Math.round(performance.now() - started) + " ms";
  } catch {
    recordServerError("/dashboard/diagnostics", "Database probe failed");
  }

  return database;
}

export default async function DiagnosticsPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  if (user.role !== "DEVELOPER") redirect("/dashboard");

  const database = await measureDatabase();
  const serverErrors = getServerErrors();
  const memory = Math.round(process.memoryUsage().rss / 1024 / 1024);
  const uptime = Math.floor(process.uptime() / 60);

  return (
    <div className="pb-8">
      <Breadcrumbs
        items={[{ label: "Tech Tracker", href: "/dashboard" }]}
        currentPage="Diagnostics"
      />
      <div className="[--page-content-width:60rem] viewport-centered">
        <h1 className="text-[22px] font-semibold sm:text-[26px] lg:text-[28px]">
          Diagnostics
        </h1>

        <div className="mt-6 grid gap-4">
          <section className="border border-neutral-200 p-4" aria-labelledby="server-performance">
            <h2 id="server-performance" className="font-semibold">Server performance</h2>
            <p className="mt-1 text-sm text-neutral-600">Snapshot at page load. Reload for updated values.</p>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div><dt>Database round trip</dt><dd className="font-semibold">{database}</dd></div>
              <div><dt>Process memory (RSS)</dt><dd className="font-semibold">{memory} MiB</dd></div>
              <div><dt>Process uptime</dt><dd className="font-semibold">{uptime} min</dd></div>
            </dl>
          </section>

          <section className="border border-neutral-200 p-4" aria-labelledby="server-errors">
            <h2 id="server-errors" className="font-semibold">Server errors</h2>
            <p className="mt-1 text-sm text-neutral-600">Up to 25 recent events from this server process.</p>
            {serverErrors.length ? (
              <ul className="mt-3 divide-y divide-neutral-200 text-sm">
                {serverErrors.map((error) => (
                  <li key={error.id} className="break-words py-2">
                    <strong>{error.type}</strong> · {error.time} · {error.route}
                    {error.digest ? " · Reference " + error.digest : ""}
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm">No server errors captured.</p>}
          </section>

          <BrowserDiagnostics />
        </div>
      </div>
    </div>
  );
}
