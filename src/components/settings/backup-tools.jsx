"use client";

import LoadingOverlay from "@/components/ui/loading-overlay";
import { useState } from "react";

import { maxBackupBytes } from "@/lib/backup-format";

const endpoint = "/api/dashboard/backup";
const primary = "inline-flex min-h-11 items-center justify-center border border-black bg-black px-4 text-xs font-bold uppercase text-white disabled:opacity-50";

export default function BackupTools() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [restoreMode, setRestoreMode] = useState("empty-only");
  const [restoring, setRestoring] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState("");

  async function downloadBackup() {
    if (downloading) return;
    setDownloading(true);
    setDownloadError("");
    try {
      const response = await fetch(endpoint);
      if (!response.ok) throw new Error("Unable to download backup");
      const filename = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1];
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = filename ?? "tech-tracker-backup.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setDownloadError("Unable to download the backup. Try again.");
    } finally {
      setDownloading(false);
    }
  }

  async function loadPreview(event) {
    event.preventDefault();
    if (!file || busy) return;
    setPreview(null);
    setError("");
    if (file.size > maxBackupBytes) {
      setError("Choose a JSON backup of 20 MB or smaller.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(endpoint, { method: "POST", body: file });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to preview the backup.");
      setPreview(result);
    } catch (failure) {
      setError(failure instanceof SyntaxError ? "Unable to preview the backup." : failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function restoreBackup() {
    if (!file || !preview || restoring) return;
    setRestoring(true);
    setError("");
    setRestoreMessage("");
    try {
      const backup = JSON.parse(await file.text());
      const response = await fetch(endpoint, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ backup, mode: restoreMode }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Restore failed.");
      setRestoreMessage(restoreMode === "overwrite" ? "Backup restored. Existing tracked data was replaced." : "Backup restored. Existing records were left unchanged.");
      setPreview(null);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div className="w-full [--page-content-width:42rem] space-y-3 viewport-centered">
      <section className="space-y-3 border border-neutral-300 p-4 sm:p-5">
        <h2 className="text-base font-bold uppercase">Download Backup</h2>
        <p className="text-sm text-neutral-600">
          Export departments, users, daily hours, notes, reporting schedules, and recipients as a JSON file.
        </p>
        <button type="button" disabled={downloading} onClick={downloadBackup} className={primary}>
          {downloading && <LoadingOverlay label="Preparing backup" />}
          {downloading ? "Preparing backup…" : "Download JSON"}
        </button>
        {downloadError && <p role="alert" className="text-sm text-red-700">{downloadError}</p>}
      </section>

      <section className="space-y-4 border border-neutral-300 p-4 sm:p-5">
        <h2 className="text-base font-bold uppercase">Restore from Backup</h2>
        <form onSubmit={loadPreview} className="space-y-3">
          <label className="block space-y-2 text-sm">
            <span className="block">Backup file (.json)</span>
            <input type="file" accept=".json,application/json" disabled={busy} required
              className="block w-full border border-neutral-300 p-2 text-xs file:mr-3 file:border-0 file:bg-neutral-100 file:px-3 file:py-2 file:text-xs file:font-semibold"
              onChange={(event) => {
                setFile(event.target.files[0] ?? null);
                setPreview(null);
                setError("");
              }} />
          </label>
          <button type="submit" disabled={!file || busy} className={primary}>
            {busy && <LoadingOverlay label="Checking backup" />}{busy ? "Checking backup…" : "Preview Restore"}
          </button>
        </form>

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {preview && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase">Restore Preview</h3>
            <p role="status" className="text-sm text-neutral-600">
              Backup created {new Date(preview.exportedAt).toLocaleString()}.
            </p>
            <div tabIndex={0} role="region" aria-label="Restore preview results" className="overflow-x-auto">
              <table className="w-full min-w-max border-collapse text-xs tabular-nums">
                <thead className="bg-neutral-200 uppercase">
                  <tr>{["Records", "Add", "Update", "Unchanged", "Conflicts"].map((header) => (
                    <th key={header} scope="col" className="px-3 py-2 text-left">{header}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {preview.sections.map(({ label, added, updated, unchanged, conflicts }) => (
                    <tr key={label} className="border-b border-neutral-200">
                      <th scope="row" className="px-3 py-2 text-left font-medium">{label}</th>
                      <td className="px-3 py-2">{added}</td>
                      <td className="px-3 py-2">{updated}</td>
                      <td className="px-3 py-2">{unchanged}</td>
                      <td className="px-3 py-2">{conflicts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <label className="block text-sm">Restore mode
              <select value={restoreMode} onChange={(event) => setRestoreMode(event.target.value)} className="ml-3 border border-neutral-300 p-2">
                <option value="empty-only">Fill empty records only</option>
                <option value="overwrite">Overwrite tracked data</option>
              </select>
            </label>
            <p className="text-sm text-neutral-600">{restoreMode === "overwrite" ? "This replaces departments, users, hours, and reporting settings from the backup." : "This adds missing records and leaves existing records unchanged."}</p>
            <button type="button" disabled={restoring} onClick={restoreBackup} className={primary}>{restoring ? "Restoring…" : "Restore backup"}</button>
          </div>
        )}
        {restoreMessage && <p role="status" className="text-sm text-green-700">{restoreMessage}</p>}
      </section>
    </div>
  );
}
