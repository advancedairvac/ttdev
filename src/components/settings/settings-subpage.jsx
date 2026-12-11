import Breadcrumbs from "@/components/ui/breadcrumbs";

export default function SettingsSubpage({ title }) {
  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Tech Tracker", href: "/dashboard" },
          { label: "Settings", href: "/dashboard/settings" },
        ]}
        currentPage={title}
      />
      <h1 className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
        {title}
      </h1>
    </>
  );
}
