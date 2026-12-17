"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import { PageLoadingDiamond } from "@/components/ui/diamond-progress";
import Input from "@/components/ui/input";

export default function TechnicianStatusFilter({ value, options }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(value);

  return (
    <>
      <Input
        as="select"
        variant="plain"
        name="status"
        aria-label="Filter by account status"
        className="cursor-pointer uppercase"
        hideEmptyOption
        value={selected}
        onChange={(event) => {
          const status = event.target.value;
          const path = "/dashboard/settings/user-management";
          startTransition(() => {
            setSelected(status);
            router.replace(status === "ALL" ? path : `${path}?status=${encodeURIComponent(status)}`, { scroll: false });
          });
        }}
    >
        {options.map(([status, label]) => <option key={status} value={status}>{label}</option>)}
      </Input>
      {pending && <PageLoadingDiamond label="Loading technicians" />}
    </>
  );
}
