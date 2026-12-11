"use client";

import { useActionState } from "react";

import Input from "@/components/ui/input";

export default function TechnicianForm({ onSubmit }) {
  const [state, action, pending] = useActionState(onSubmit, {});

  return (
    <section className="w-full max-w-[700px]">
      <form action={action} className="w-full">
        <fieldset disabled={pending} className="flex w-full min-w-0 flex-col gap-[9px]">
          <Input
            name="name"
            label="Name"
            autoComplete="off"
            required
            maxLength={100}
            defaultValue={state.values?.name}
            error={state.errors?.name}
          />
          <Input
            name="email"
            label="Email"
            type="email"
            autoComplete="off"
            required
            maxLength={254}
            defaultValue={state.values?.email}
            error={state.errors?.email}
          />

          {state.error && <p role="alert" className="mt-2 text-sm leading-6 text-red-600">{state.error}</p>}
          {state.success && <p role="status" className="mt-2 text-sm leading-6 text-green-700">{state.success}</p>}

          <button
            type="submit"
            className="flex h-[48px] w-full items-center justify-center rounded-none border border-[#111111] bg-[#111111] px-4 text-xs font-semibold uppercase tracking-[0.03em] text-white transition-colors hover:bg-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-60 lg:text-sm"
          >
            {pending ? "Preparing…" : "Send Invite"}
          </button>
        </fieldset>
      </form>
    </section>
  );
}
