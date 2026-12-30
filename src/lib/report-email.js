import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { reportProgressImage } from "@/lib/report-progress-image";
import { resolveReportSubject } from "@/lib/report-subject.mjs";
import { recordServerError } from "@/lib/server-diagnostics";

const escape = (value) => value.replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

const bodyFont = "'Avenir Next',Avenir,Arial,sans-serif";
const brandFont = "Montserrat,'Avenir Next',Arial,sans-serif";

function renderTable({ heading, headers, rows }) {
  const cells = (values, tag, style) => values.map((value) =>
    `<${tag} style="${style}">${escape(value).replace(/\r?\n/g, "<br>")}</${tag}>`).join("");
  return `<h2 style="font-family:${bodyFont};font-size:14px;font-weight:700;text-transform:uppercase;margin:28px 0 12px;padding-left:8px;color:#111">${escape(heading)}</h2>
    <div class="report-table-wrap" style="width:100%;overflow-x:auto">
    <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-family:${bodyFont};font-size:12px;color:#111">
      <thead><tr>${cells(headers, "th", "background:#d5d5d5;text-align:left;padding:8px 10px;font-size:10px;font-weight:700;text-transform:uppercase")}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${cells(row, "td", "border-bottom:1px solid #e5e5e5;padding:8px 10px;vertical-align:top;font-size:11px;font-weight:500")}</tr>`).join("")}</tbody>
    </table></div>`;
}

export async function deliverReportEmail({ email, subject, title, date, period, dayStatus, efficiency, summary, tables }, idempotencyKey) {
  const resolvedSubject = resolveReportSubject(subject, date);
  if (!resolvedSubject) return { error: "The report date is invalid." };
  const apiKey = process.env.RESEND_API_KEY;
  const configuredFrom = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !configuredFrom) return { error: "Set RESEND_API_KEY and RESEND_FROM_EMAIL to send reports." };

  const senderAddress = configuredFrom.match(/<([^<>]+)>$/)?.[1].trim() ?? configuredFrom;
  const senderName = title.replace(/ Report$/, " Technician Report");
  const from = `${senderName} <${senderAddress}>`;

  const html = `<style>
      @media only screen and (max-width: 600px) {
        .report-metric { display:block !important; width:auto !important; border-right:0 !important; border-bottom:1px solid #ddd !important; }
        .report-metric:last-child { border-bottom:0 !important; }
        .report-container { padding:14px !important; }
        .report-table-wrap table { min-width:640px !important; }
        .report-footer span { display:block !important; }
      }
    </style>
    <div class="report-container" style="max-width:760px;margin:0 auto;padding:20px;font-family:${bodyFont};font-size:14px;line-height:1.4;color:#111;background:#fff">
    <div style="border-bottom:1px solid #d5d5d5;padding-bottom:12px"><img src="cid:tech-tracker-logo" width="72" alt="Advanced Air &amp; Vacuum" style="display:block;width:72px;height:auto;border:0"></div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:12px 0 18px"><tr>
      <td style="vertical-align:top;font-family:${brandFont};font-size:13px"><strong>Tech Tracker</strong> / ${escape(title)}</td>
      ${efficiency ? `<td width="64" rowspan="2" align="right" style="vertical-align:top"><img src="cid:tech-tracker-progress" width="60" height="60" alt="Efficiency: ${escape(efficiency)}" style="display:block;border:0"></td>` : ""}
    </tr><tr>
      <td style="font-size:12px;color:#333;padding:16px 0 0;vertical-align:middle">
        <table role="presentation" cellspacing="0" cellpadding="0"><tr>
          <td width="32" style="width:32px;vertical-align:middle;padding-right:8px"><img src="cid:tech-tracker-calendar" width="24" height="23" alt="" style="display:block;width:24px;height:23px;border:0"></td>
          <td style="vertical-align:middle"><strong style="font-family:${brandFont};text-transform:uppercase">${escape(period || date)}</strong>${dayStatus ? ` / <span style="font-size:11px">${escape(dayStatus)}</span>` : ""}</td>
        </tr></table>
      </td>
    </tr></table>
    ${summary.length ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #ddd"><tr>
      ${summary.map(({ label, value }, index) => `<td class="report-metric" style="vertical-align:middle;padding:12px 10px;border-right:${index === summary.length - 1 ? "0" : "1px solid #e5e5e5"}">
        <strong style="display:block;font-family:${brandFont};font-size:16px;font-weight:700;text-transform:uppercase">${escape(value)}</strong>
        <span style="font-size:10px;color:#333;text-transform:uppercase;font-weight:600">${escape(label)}</span>
      </td>`).join("")}
    </tr></table>` : ""}
    ${tables.map(renderTable).join("")}
    <div class="report-footer" style="border-top:1px solid #d5d5d5;margin-top:48px;padding-top:12px;font-family:${brandFont}">
      <span style="font-size:18px">Men produce, boys consume.</span>
      <span style="float:right;font-size:10px;color:#444;padding-top:5px">Tech Tracker v2 © ${new Date().getFullYear()} Advanced Air &amp; Vacuum</span>
    </div>
  </div>`;

  try {
    const [logo, calendar, progress] = await Promise.all([
      readFile(join(process.cwd(), "public", "logo.png")),
      readFile(join(process.cwd(), "public", "calendar-email.png")),
      efficiency ? reportProgressImage(efficiency) : null,
    ]);
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }) },
      body: JSON.stringify({
        from, to: [email], subject: resolvedSubject, html,
        attachments: [
          { filename: "logo.png", content: logo.toString("base64"), content_id: "tech-tracker-logo" },
          { filename: "calendar-email.png", content: calendar.toString("base64"), content_id: "tech-tracker-calendar" },
          ...(efficiency ? [{
            filename: "progress.png",
            content: progress.toString("base64"),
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
