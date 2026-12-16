"use client";

import { useState } from "react";

import { maxBackupBytes } from "@/lib/backup-format";

const endpoint = "/api/dashboard/backup";
const primary = "inline-flex min-h-11 items-center justify-center border border-black bg-black px-4 text-xs font-bold uppercase text-white disabled:opacity-50";

export default function BackupTools() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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

  return (
    <div className="w-full max-w-[42rem] space-y-3 lg:mx-auto">
      <section className="space-y-3 border border-neutral-300 p-4 sm:p-5">
        <h2 className="text-base font-bold uppercase">Download Backup</h2>
        <p className="text-sm text-neutral-600">
          Export departments, users, daily hours, notes, reporting schedules, and recipients as a JSON file.
        </p>
        <a href={endpoint} download className={primary}>Download JSON</a>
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
            {busy ? "Checking backup…" : "Preview Restore"}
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
            <p className="text-sm text-neutral-600">Restore confirmation is currently unavailable. Preview leaves database records untouched.</p>
          </div>
        )}
      </section>
    </div>
  );
}
