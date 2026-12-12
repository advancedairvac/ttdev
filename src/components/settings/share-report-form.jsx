"use client";

import { useId, useState } from "react";

import Input from "@/components/ui/input";

const reportStyles = `
  body { max-width: 960px; margin: 32px auto; padding: 0 16px; font: 14px/1.5 Arial, sans-serif; color: #171717; }
  svg { width: 24px; vertical-align: middle; }
  header svg, section > div:first-child svg { width: 112px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border-bottom: 1px solid #ddd; padding: 8px; text-align: left; }
  thead { background: #eee; }
  dl { display: flex; flex-wrap: wrap; border: 1px solid #ddd; }
  dl > div { padding: 12px; }
  dd { margin: 0; font-weight: bold; }
  footer { border-top: 1px solid #ddd; margin-top: 24px; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
`;

export default function ShareReportForm({ previewRef, title, date }) {
  const id = useId();
  const [message, setMessage] = useState("");

  function share(event) {
    event.preventDefault();
    const preview = previewRef.current;
    if (!date || !preview?.querySelector("table thead") || preview.querySelector('[role="status"], [role="alert"]')) {
      setMessage("Wait for the report to finish loading before sharing.");
      return;
    }

    const fields = new FormData(event.currentTarget);
    const email = fields.get("email").trim();
    const subject = fields.get("subject").trim() || `${title} • ${date}`;
    const filename = `tech-tracker-${title.toLowerCase().replaceAll(" ", "-")}-${date}.html`;
    const report = new Blob([
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
      "<title>Tech Tracker Report</title><style>", reportStyles, "</style><body>", preview.outerHTML, "</body></html>",
    ], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(report);
    const download = document.createElement("a");
    download.href = url;
    download.download = filename;
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    const body = `Please find the Tech Tracker ${title.toLowerCase()} attached.\r\n\r\n`;
    setMessage(`Attach ${filename} to your email draft before sending.`);
    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <section aria-labelledby={id} className="mb-8 w-full max-w-[42rem] border-t border-neutral-300 pt-5">
      <h2 id={id} className="mb-3 text-base font-bold uppercase">Share by Email</h2>
      <form onSubmit={share} className="grid gap-3">
        <Input id={`${id}-email`} name="email" type="email" label="Recipient Email" required showRequiredIndicator={false} maxLength={254} />
        <Input key={`${title}-${date}`} id={`${id}-subject`} name="subject" label="Subject" defaultValue={date ? `${title} • ${date}` : title} maxLength={200} />
        <button type="submit" disabled={!date} className="min-h-11 w-fit cursor-pointer bg-black px-4 text-xs font-semibold uppercase text-white disabled:opacity-50">
          Download Report &amp; Open Email
        </button>
        <p role="status" className="text-xs text-neutral-600 empty:hidden">{message}</p>
      </form>
    </section>
  );
}
