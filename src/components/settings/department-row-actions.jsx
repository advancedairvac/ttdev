"use client";

import { useId, useRef } from "react";

import DepartmentActionForm from "@/components/settings/department-action-form";
import Input from "@/components/ui/input";

const dialogClass = "m-auto w-[min(100%-2rem,32rem)] border border-neutral-300 bg-white p-5 text-left backdrop:bg-black/30";
const actionClass = "inline-flex min-h-8 items-center justify-center border px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black";

export default function DepartmentRowActions({ name, onEdit, onDelete }) {
  const id = useId();
  const trigger = useRef(null);
  const editDialog = useRef(null);
  const deleteDialog = useRef(null);

  function openDialog(event, dialog) {
    trigger.current = event.currentTarget;
    dialog.current.showModal();
  }

  return (
    <>
      <div className="inline-flex items-center gap-2 whitespace-nowrap">
        <button
          type="button"
          aria-label={`Edit ${name}`}
          onClick={(event) => openDialog(event, editDialog)}
          className={`${actionClass} border-neutral-300 text-black hover:border-black hover:bg-neutral-100`}
        >
          Edit
        </button>
        <button
          type="button"
          aria-label={`Delete ${name}`}
          onClick={(event) => openDialog(event, deleteDialog)}
          className={`${actionClass} border-red-300 text-red-700 hover:border-red-700 hover:bg-red-50`}
        >
          Delete
        </button>
      </div>

      <dialog
        ref={editDialog}
        onClose={() => trigger.current?.focus()}
        aria-labelledby={id + "-title"}
        className={dialogClass}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={id + "-title"} className="text-base font-bold uppercase">Edit Department</h2>
          <button
            type="button"
            onClick={() => editDialog.current.close()}
            className="px-2 py-1 text-sm underline hover:text-neutral-600 focus-visible:outline-2 focus-visible:outline-black"
          >
            Close
          </button>
        </div>
        <DepartmentActionForm label="Save" action={onEdit}>
          <Input id={id + "-name"} name="name" label="Department name" required maxLength={80} defaultValue={name} />
        </DepartmentActionForm>
      </dialog>
      <dialog
        ref={deleteDialog}
        onClose={() => trigger.current?.focus()}
        aria-labelledby={id + "-delete-title"}
        aria-describedby={id + "-delete-description"}
        className={dialogClass}
      >
        <h2 id={id + "-delete-title"} className="text-base font-bold uppercase">Delete Department</h2>
        <p id={id + "-delete-description"} className="mb-5 mt-2 break-words text-sm text-neutral-700">
          Delete <strong>{name}</strong>? This action cannot be undone.
        </p>

        <DepartmentActionForm label="Delete" action={onDelete} destructive>
          <button
            type="button"
            onClick={() => deleteDialog.current.close()}
            className="min-h-11 border border-neutral-400 px-4 text-xs font-semibold uppercase hover:border-black focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black"
          >
            Cancel
          </button>
        </DepartmentActionForm>
      </dialog>
    </>
  );
}
