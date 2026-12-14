import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { reportProgressImage } from "@/lib/report-progress-image";
import { recordServerError } from "@/lib/server-diagnostics";

const escape = (value) => value.replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

function renderTable({ heading, headers, rows }) {
  const cells = (values, tag, style) => values.map((value) =>
    `<${tag} style="${style}">${escape(value).replace(/\r?\n/g, "<br>")}</${tag}>`).join("");
  return `<h2 style="font-size:16px;margin:24px 0 12px">${escape(heading)}</h2>
    <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:12px">
      <thead><tr>${cells(headers, "th", "background:#ddd;text-align:left;padding:8px")}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${cells(row, "td", "border-bottom:1px solid #ddd;padding:8px;vertical-align:top")}</tr>`).join("")}</tbody>
    </table>`;
}

export async function deliverReportEmail({ email, subject, title, date, period, dayStatus, efficiency, summary, tables }, idempotencyKey) {
  const apiKey = process.env.RESEND_API_KEY;
  const configuredFrom = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !configuredFrom) return { error: "Set RESEND_API_KEY and RESEND_FROM_EMAIL to send reports." };

  const senderAddress = configuredFrom.match(/<([^<>]+)>$/)?.[1].trim() ?? configuredFrom;
  const senderName = title.replace(/ Report$/, " Technician Report");
  const from = `${senderName} <${senderAddress}>`;

  const html = `<style>
      @media only screen and (max-width: 600px) {
        .report-metric { display:block !important; width:auto !important; border-right:0 !important; border-bottom:1px solid #ddd !important; }
      }
    </style>
    <div style="max-width:960px;margin:auto;padding:16px;font:14px/1.5 Arial,sans-serif;color:#171717">
    <div style="border-bottom:1px solid #ddd;padding-bottom:14px"><img src="cid:tech-tracker-logo" width="112" alt="Advanced Air &amp; Vacuum" style="display:block;width:112px;height:auto;border:0"></div>
    <p style="margin:14px 0 0"><strong>Tech Tracker</strong> / ${escape(title)}</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:6px 0 22px"><tr>
      <td style="font-size:13px;color:#555;padding:14px 0;vertical-align:middle">
        <strong style="text-transform:uppercase">${escape(period || date)}</strong>${dayStatus ? ` / ${escape(dayStatus)}` : ""}
      </td>
      ${efficiency ? `<td width="72" align="right"><img src="cid:tech-tracker-progress" width="72" height="72" alt="Efficiency: ${escape(efficiency)}" style="display:block;border:0"></td>` : ""}
    </tr></table>
    ${summary.length ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #ddd"><tr>
      ${summary.map(({ label, value }, index) => `<td class="report-metric" style="vertical-align:top;padding:12px;border-right:${index === summary.length - 1 ? "0" : "1px solid #ddd"}">
        <strong style="display:block;font-size:18px">${escape(value)}</strong>
        <span style="font-size:11px;color:#555;text-transform:uppercase">${escape(label)}</span>
      </td>`).join("")}
    </tr></table>` : ""}
    ${tables.map(renderTable).join("")}
    <p style="border-top:1px solid #ddd;margin-top:28px;padding-top:12px">Men produce, boys consume.</p>
  </div>`;

  try {
    const logo = await readFile(join(process.cwd(), "public", "logo.png"));
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }) },
      body: JSON.stringify({
        from, to: [email], subject, html,
        attachments: [
          { filename: "logo.png", content: logo.toString("base64"), content_id: "tech-tracker-logo" },
          ...(efficiency ? [{
            filename: "progress.png",
            content: reportProgressImage(efficiency).toString("base64"),
            content_id: "tech-tracker-progress",
          }] : []),
        ],
      }),
      signal: AbortSignal.timeout(idempotencyKey ? 5_000 : 15_000),
    });
    if (response.ok || (idempotencyKey && response.status === 409 &&
        (await response.json()).name === "invalid_idempotent_request")) return { success: true };
    recordServerError("/dashboard/settings/reporting/review", `Resend rejected the report (${response.status})`);
    if (response.status === 401 || response.status === 403) {
      return { error: "Resend rejected the sender or API key. Check the sending domain and key permissions." };
    }
    return { error: "Resend could not accept this email. Check the recipient and try again." };
  } catch {
    recordServerError("/dashboard/settings/reporting/review", "Resend report request did not complete");
    return { error: "Could not confirm the send. Check Resend Logs before retrying." };
  }
}
