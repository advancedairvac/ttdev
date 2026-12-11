"use client";

import { useId, useRef } from "react";

import DepartmentActionForm from "@/components/settings/department-action-form";
import Input from "@/components/ui/input";

const dialogClass = "m-auto w-[min(100%-2rem,32rem)] border border-neutral-300 bg-white p-5 text-left backdrop:bg-black/30";

export default function DepartmentRowActions({ name, onEdit, onDelete }) {
  const id = useId();
  const trigger = useRef(null);
  const menu = useRef(null);
  const editDialog = useRef(null);
  const deleteDialog = useRef(null);

  function positionMenu(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const openUp = window.innerHeight - bounds.bottom < 160;
    Object.assign(menu.current.style, {
      right: Math.max(8, window.innerWidth - bounds.right) + "px",
      top: openUp ? "auto" : bounds.bottom + 4 + "px",
      bottom: openUp ? window.innerHeight - bounds.top + 4 + "px" : "auto",
    });
  }

  function openDialog(dialog) {
    menu.current.hidePopover();
    dialog.current.showModal();
  }

  return (
    <>
      <button
        type="button"
        aria-label={`Actions for ${name}`}
        ref={trigger}
        popoverTarget={id}
        onClick={positionMenu}
        className="inline-flex size-9 items-center justify-center text-lg font-semibold leading-none hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black"
      >
        <span aria-hidden="true">⋯</span>
      </button>

      <div
        id={id}
        ref={menu}
        popover="auto"
        className="fixed inset-auto m-0 w-44 space-y-1 border border-neutral-300 bg-white p-2 text-left shadow-md"
      >
        <button
          type="button"
          onClick={() => openDialog(editDialog)}
          className="block min-h-10 w-full px-3 text-left text-sm hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => openDialog(deleteDialog)}
          className="block min-h-10 w-full px-3 text-left text-sm text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black"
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
