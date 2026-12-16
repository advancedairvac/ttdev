export const navigation = [
  { label: "DASHBOARD", href: "/dashboard", type: "primary" },
  { label: "TREND", href: "/dashboard/trend", type: "primary" },
  { label: "DIAGNOSTICS", href: "/dashboard/diagnostics", type: "primary", developerOnly: true },
  { label: "Settings", href: "/dashboard/settings", type: "secondary" },
  { label: "Sales Tracker", href: "https://advancedsalestracker.com/", type: "secondary", external: true },
  { label: "New Technician", href: "/dashboard/technicians/new", type: "secondary", adminOnly: true },
  { label: "Logout", action: "logout", type: "secondary" },
];
 