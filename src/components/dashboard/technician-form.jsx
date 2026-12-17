"use client";

import LoadingOverlay from "@/components/ui/loading-overlay";
import { useActionState, useState } from "react";

import Input from "@/components/ui/input";

const roleLabels = { ADMIN: "Admin", TECHNICIAN: "Technician" };
const statusLabels = { ACTIVE: "Active", TERMINATED: "Terminate", LEAVE: "Leave" };

export default function TechnicianForm({
  onSubmit,
  initialValues,
  departments = [],
  canManageAccount = false,
  submitLabel = "Add",
  pendingLabel = "Preparing…",
}) {
  const [state, action, pending] = useActionState(onSubmit, {});
  const isEditing = Boolean(initialValues);
  const [role, setRole] = useState(initialValues?.role ?? "TECHNICIAN");
  const [departmentId, setDepartmentId] = useState(
    initialValues ? initialValues.departmentId ?? "unassigned" : "",
  );
  const titleInput = (
    <Input
      name="title"
      label="Title"
      floatLabel={isEditing}
      maxLength={100}
      defaultValue={state.values?.title ?? initialValues?.title ?? ""}
      error={state.errors?.title}
    />
  );

  return (
    <section className={isEditing ? "w-full" : "w-full viewport-centered [--page-content-width:700px]"}>
      <form action={action} className="w-full">
        <fieldset disabled={pending} className="flex w-full min-w-0 flex-col gap-[9px]">
          <Input
            name="name"
            label="Name"
            floatLabel={isEditing}
            autoComplete="off"
            required
            showRequiredIndicator={isEditing}
            maxLength={100}
            defaultValue={state.values?.name ?? initialValues?.name}
            error={state.errors?.name}
          />
          {titleInput}
          {role === "ADMIN" && <>
            <Input name="email" label="Email" type="email" required maxLength={254} defaultValue={initialValues?.email ?? ""} error={state.errors?.email} />
            <Input name="username" label="Username" maxLength={100} defaultValue={initialValues?.username ?? ""} error={state.errors?.username} />
          </>}
              <Input
                as="select"
                name="departmentId"
                label="Dept."
                floatLabel={isEditing}
                aria-label="Department"
                hideEmptyOption
                required={false}
                showRequiredIndicator={false}
                value={departmentId}
                onChange={(event) => setDepartmentId(event.target.value)}
                error={state.errors?.departmentId}
              >
                {!isEditing && <option value="" disabled hidden />}
                <option value="unassigned">Unassigned</option>
                {departments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </Input>
          {isEditing && (
            <>
              {canManageAccount ? (
                <Input
                  as="select"
                  name="role"
                  label="Role"
                  floatLabel
                  hideEmptyOption
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  error={state.errors?.role}
                >
                  {Object.entries(roleLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </Input>
              ) : (
                <Input label="Role" id="technician-role" value={roleLabels[initialValues.role]} readOnly />
              )}
              {canManageAccount ? (
                <Input
                  as="select"
                  name="status"
                  label="Status"
                  floatLabel
                  hideEmptyOption
                  defaultValue={state.values?.status ?? (initialValues.status === "INVITED" ? "" : initialValues.status)}
                  error={state.errors?.status}
                >
                  {initialValues.status === "INVITED" && <option value="">Invited</option>}
                  {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </Input>
              ) : (
                <Input label="Status" id="technician-status" value={statusLabels[initialValues.status] ?? "Invited"} readOnly />
              )}
            </>
          )}

          {state.error && <p role="alert" className="mt-2 text-sm leading-6 text-red-600">{state.error}</p>}
          {!isEditing && departments.length === 0 && (
            <p role="status" className="text-sm text-neutral-600">Create a department in Settings before adding a technician.</p>
          )}
          <button
            disabled={!isEditing && departments.length === 0}
            type="submit"
            className="flex h-[48px] w-full items-center justify-center rounded-none border border-[#111111] bg-[#111111] px-4 text-xs font-semibold uppercase tracking-[0.03em] text-white transition-colors hover:bg-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-60 lg:text-sm"
          >
            {pending && <LoadingOverlay label="Saving technician" />}{pending ? pendingLabel : submitLabel}
          </button>
          {state.success && <p role="status" className="text-sm leading-6 text-green-700">{state.success}</p>}
        </fieldset>
      </form>
    </section>
  );
}
