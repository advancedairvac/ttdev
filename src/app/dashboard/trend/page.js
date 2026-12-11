import Breadcrumbs from "@/components/ui/breadcrumbs";

import PageTagline from "@/components/ui/page-tagline";

export const metadata = { title: "Trend" };

export default function TrendPage() {
  return (
    <>
      <Breadcrumbs items={[{ label: "Tech Tracker", href: "/dashboard" }]} currentPage="Trend" />
      <h1 className="mt-5 text-[22px] font-semibold leading-[1.3] sm:text-[26px] lg:text-[28px]">
        Trend
      </h1>
      <p className="mt-4 text-sm text-neutral-600">Trend reports are not available yet.</p>
      <PageTagline>Make haste slowly.</PageTagline>
    </>
  );
}
