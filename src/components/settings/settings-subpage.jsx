import Breadcrumbs from "@/components/ui/breadcrumbs";

export default function SettingsSubpage({ title, parent }) {
  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Tech Tracker", href: "/dashboard" },
          { label: "Settings", href: "/dashboard/settings" },
          ...(parent ? [parent] : []),
        ]}
        currentPage={title}
      />
      <h1 className="sr-only">
        {title}
      </h1>
    </>
  );
}
