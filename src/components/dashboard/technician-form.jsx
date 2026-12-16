"use client";

import { useActionState } from "react";

import Input from "@/components/ui/input";

const roleLabels = { ADMIN: "Admin", TECHNICIAN: "Technician" };
const statusLabels = { ACTIVE: "Active", TERMINATED: "Terminate", LEAVE: "Leave" };

export default function TechnicianForm({
  onSubmit,
  initialValues,
  departments,
  canManageAccount = false,
  submitLabel = "Send Invite",
  pendingLabel = "Preparing…",
}) {
  const [state, action, pending] = useActionState(onSubmit, {});
  const isEditing = Boolean(departments);
  const titleInput = (
    <Input
      name="title"
      label="Title"
      maxLength={100}
      defaultValue={state.values?.title ?? initialValues?.title ?? ""}
      error={state.errors?.title}
    />
  );

  return (
    <section className="w-full max-w-[700px] lg:mx-auto">
      <form action={action} className="w-full">
        <fieldset disabled={pending} className="flex w-full min-w-0 flex-col gap-[9px]">
          <Input
            name="name"
            label="Name"
            autoComplete="off"
            required
            showRequiredIndicator={isEditing}
            maxLength={100}
            defaultValue={state.values?.name ?? initialValues?.name}
            error={state.errors?.name}
          />
          {!isEditing && titleInput}
          <Input
            name="email"
            label="Email"
            type="email"
            autoComplete="off"
            required
            showRequiredIndicator={isEditing}
            maxLength={254}
            defaultValue={state.values?.email ?? initialValues?.email}
            error={state.errors?.email}
          />

          {departments && (
            <>
              <Input label="Username" id="technician-username" value={initialValues.username ?? "Not set"} readOnly />
              {titleInput}
              <Input
                as="select"
                name="departmentId"
                label="Department"
                floatLabel
                hideEmptyOption
                defaultValue={state.values?.departmentId ?? initialValues.departmentId ?? "unassigned"}
                error={state.errors?.departmentId}
              >
                <option value="unassigned">Unassigned</option>
                {departments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </Input>
              {canManageAccount ? (
                <Input
                  as="select"
                  name="role"
                  label="Role"
                  floatLabel
                  hideEmptyOption
                  defaultValue={state.values?.role ?? initialValues.role}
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
                  {initialValues.status === "INVITED" && <option value="" disabled>Invited</option>}
                  {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </Input>
              ) : (
                <Input label="Status" id="technician-status" value={statusLabels[initialValues.status] ?? "Invited"} readOnly />
              )}
            </>
          )}

          {state.error && <p role="alert" className="mt-2 text-sm leading-6 text-red-600">{state.error}</p>}
          {state.success && <p role="status" className="mt-2 text-sm leading-6 text-green-700">{state.success}</p>}

          <button
            type="submit"
            className="flex h-[48px] w-full items-center justify-center rounded-none border border-[#111111] bg-[#111111] px-4 text-xs font-semibold uppercase tracking-[0.03em] text-white transition-colors hover:bg-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-60 lg:text-sm"
          >
            {pending ? pendingLabel : submitLabel}
          </button>
        </fieldset>
      </form>
    </section>
  );
}
