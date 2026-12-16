"use client";

import Link from "@/components/ui/navigation-link";
import { usePathname } from "next/navigation";

import SvgIcon from "@/components/icons/svg-icons";
import { navigation } from "@/config/navigation";

export default function AppSidebar({
  user = null,
  mobile = false,
  onNavigate,
}) {
  const pathname = usePathname();

  const items = navigation.filter((item) =>
    (!item.developerOnly || user?.canViewDiagnostics) && (!item.adminOnly || user?.canManageTechnicians),
  );

  const primaryItems = items.filter((item) => item.type === "primary");
  const secondaryItems = items.filter((item) => item.type === "secondary");

  // ============================================
  // USER INITIALS
  // ============================================

  const getInitials = (name) => {
    if (!name || typeof name !== "string") return "U";

    const words = name.trim().split(/\s+/).filter(Boolean);

    if (words.length === 0) return "U";

    if (words.length === 1) {
      return words[0].charAt(0).toUpperCase();
    }

    return (
      words[0].charAt(0) + words[words.length - 1].charAt(0)
    ).toUpperCase();
  };

  const initials = getInitials(user?.name);

  // ============================================
  // LINK STYLES
  // ============================================

  const linkBaseClasses = [
    "group relative block w-fit max-w-full",
    "text-left transition-colors duration-200",
    "after:absolute after:bottom-0 after:left-0",
    "after:h-px after:w-full",
    "after:origin-left after:scale-x-0",
    "after:bg-current",
    "after:transition-transform after:duration-300",
    "after:ease-out",
    "hover:after:scale-x-100",
    "focus-visible:outline-none",
    "focus-visible:after:scale-x-100",
  ].join(" ");

  const primaryClasses = (active) =>
    [
      linkBaseClasses,
      "text-[22px] font-bold uppercase leading-[1.4]",
      active
        ? "text-[#005cb9] after:scale-x-100"
        : "text-black hover:text-[#005cb9]",
    ].join(" ");

  const secondaryClasses = (active) =>
    [
      linkBaseClasses,
      "text-[15px] font-medium leading-[1.9]",
      active
        ? "text-[#005cb9] after:scale-x-100"
        : "text-black hover:text-[#005cb9]",
    ].join(" ");

  // ============================================
  // RENDER NAVIGATION ITEM
  // ============================================

  const renderItem = (item, index) => {
    const active = pathname === item.href;

    const classes =
      item.type === "primary"
        ? primaryClasses(active)
        : secondaryClasses(active);

    // LOGOUT

    if (item.action === "logout") {
      return (
        <li key={`${item.label}-${index}`}>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className={classes}>
              {item.label}
            </button>
          </form>
        </li>
      );
    }

    if (item.external) {
      return (
        <li key={item.label}>
          <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onNavigate}
            className={classes}
          >
            {item.label}<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </li>
      );
    }

    // INTERNAL LINK

    return (
      <li key={`${item.label}-${index}`}>
        <Link
          href={item.href}
          prefetch={item.developerOnly ? false : undefined}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={classes}
        >
          {item.label}
        </Link>
      </li>
    );
  };

  // ============================================
  // SIDEBAR
  // ============================================

  return (
    <aside
      className={[
        "flex h-full flex-col bg-white text-black",
        mobile
          ? "relative w-[min(82vw,320px)]"
          : [
              "sticky top-0 hidden h-screen shrink-0",
              "w-[clamp(240px,21.2vw,360px)]",
              "border-r border-neutral-200 md:flex",
            ].join(" "),
      ].join(" ")}
    >
      {/* ACCOUNT BADGE - DESKTOP ONLY */}

      {!mobile && (
        <div className="absolute right-8 top-8 z-10 flex h-7 w-7 items-center justify-center">
          <span
            aria-label={`${user?.name || "User"} account`}
            title={user?.name || "User"}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-black text-[11px] font-medium uppercase text-white"
          >
            {initials}
          </span>
        </div>
      )}

      {/* COMPANY LOGO - DESKTOP ONLY */}

      {!mobile && (
        <div className="pb-10 pt-16">
          <Link
            href="/dashboard"
            aria-label="Tech Tracker Dashboard"
            onClick={onNavigate}
            className="flex w-full items-center justify-center"
          >
            <SvgIcon
              name="logo"
              className="h-auto w-[222px] max-w-full text-black"
            />
          </Link>
        </div>
      )}

      {/* NAVIGATION */}

      <nav
        aria-label="Main navigation"
        className={[
          "flex-1 overflow-y-auto px-5 pb-5",
          mobile ? "pt-12" : "pt-8",
          "sm:px-7",
        ].join(" ")}
      >
        <ul className="space-y-3">{primaryItems.map(renderItem)}</ul>

        {secondaryItems.length > 0 && (
          <div className="mt-10 pt-5">
            <ul className="space-y-1">{secondaryItems.map(renderItem)}</ul>
          </div>
        )}
      </nav>
    </aside>
  );
}
