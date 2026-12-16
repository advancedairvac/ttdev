"use client";

import LoadingOverlay from "@/components/ui/loading-overlay";
import { useId, useState } from "react";

import Input from "@/components/ui/input";
import { sendReportEmail } from "@/app/dashboard/settings/reporting/review/actions";



export default function ShareReportForm({ previewRef, title, date, period }) {
  const id = useId();
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState(false);

  async function share(event) {
    event.preventDefault();
    if (sending) return;
    const preview = previewRef.current;
    const tables = [...(preview?.querySelectorAll("table") ?? [])].filter((table) => table.tHead);
    if (!date || !tables.length || preview.querySelector('[role="status"], [role="alert"]')) {
      setFailed(true);
      setMessage("Load a report with data before sending.");
      return;
    }

    const fields = new FormData(event.currentTarget);
    const payload = {
      email: fields.get("email").trim(),
      subject: fields.get("subject").trim() || title + " - " + date,
      title,
      date,
      period: preview.querySelector("time")?.textContent.trim() || period,
      dayStatus: preview.querySelector("[data-report-summary] p")?.innerText.trim() ?? "",
      efficiency: preview.querySelector("[data-report-efficiency]")?.innerText.replace(/^\s*Efficiency:\s*/i, "").trim() ?? "",
      summary: [...preview.querySelectorAll("dl > div")].map((node) => ({
        label: node.querySelector("dt").textContent.trim(),
        value: node.querySelector("dd").textContent.trim(),
      })),
      tables: tables.map((table) => ({
        heading: table.closest("section")?.querySelector("h2")?.textContent.trim() ?? "",
        headers: [...table.tHead.rows[0].cells].map((cell) => cell.innerText.trim()),
        rows: [...table.tBodies].flatMap((body) => [...body.rows].map((row) => [...row.cells].map((cell) => cell.innerText.trim()))),
      })),
    };

    setSending(true);
    setMessage("");
    try {
      const result = await sendReportEmail(payload);
      setFailed(!result.success);
      setMessage(result.success ? "Report sent." : result.error);
    } catch {
      setFailed(true);
      setMessage("Could not confirm the send. Check Resend Logs before retrying.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby={id} className="mb-8 w-full max-w-[42rem] border-t border-neutral-300 pt-5">
      <h2 id={id} className="mb-3 text-base font-bold uppercase">Share by Email</h2>
      <form onSubmit={share} className="grid gap-3">
        <Input id={`${id}-email`} name="email" type="email" label="Recipient Email" required showRequiredIndicator={false} maxLength={254} />
        <Input key={`${title}-${date}`} id={`${id}-subject`} name="subject" label="Subject" defaultValue={date ? title + " - " + date : title} maxLength={200} />
        <button type="submit" disabled={!date || sending} className="min-h-11 w-fit cursor-pointer bg-black px-4 text-xs font-semibold uppercase text-white disabled:opacity-50">
          {sending && <LoadingOverlay label="Sending report" />}{sending ? "Sending…" : "Send"}
        </button>
        <p role={failed ? "alert" : "status"} className={`text-xs empty:hidden ${failed ? "text-red-700" : "text-neutral-600"}`}>{message}</p>
      </form>
    </section>
  );
}
