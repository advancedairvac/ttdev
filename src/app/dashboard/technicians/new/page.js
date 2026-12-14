import TechnicianForm from "@/components/dashboard/technician-form";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import PageTagline from "@/components/ui/page-tagline";

import { prepareTechnicianInvite } from "./actions";

export const metadata = { title: "New Technician" };

export default function NewTechnicianPage() {
  return (
    <>
      <Breadcrumbs
        items={[{ label: "Tech Tracker", href: "/dashboard" }]}
        currentPage="New Technician"
      />

      <h1 className="sr-only">New Technician</h1>
      <TechnicianForm onSubmit={prepareTechnicianInvite} pendingLabel="Sending Invite…" />
      <PageTagline>A cord of many strands is not quickly broken.</PageTagline>
    </>
  );
}
