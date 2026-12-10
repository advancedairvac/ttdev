import Breadcrumbs from "@/components/ui/breadcrumbs";

export const metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <Breadcrumbs
        items={[{ label: "Tech Tracker", href: "/dashboard" }]}
        currentPage="Dashboard"
      />
      <h1 className="mt-5 text-[22px] font-semibold leading-[1.3] sm:text-[26px] lg:text-[28px]">
        Dashboard
      </h1>
    </>
  );
}
