"use client";

import { useRouter } from "next/navigation";

import Input from "@/components/ui/input";

export default function TechnicianStatusFilter({ value, options }) {
  const router = useRouter();

  return (
    <Input
      as="select"
      variant="plain"
      name="status"
      aria-label="Filter by account status"
      className="cursor-pointer uppercase"
      hideEmptyOption
      value={value}
      onChange={(event) => {
        const status = event.target.value;
        const path = "/dashboard/settings/technicians";
        router.replace(status === "ACTIVE" ? path : `${path}?status=${encodeURIComponent(status)}`, { scroll: false });
      }}
    >
      {options.map(([status, label]) => <option key={status} value={status}>{label}</option>)}
    </Input>
  );
}
