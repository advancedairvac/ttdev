import Link from "@/components/ui/navigation-link";

import SvgIcon from "@/components/icons/svg-icons";

export default function SettingsCard({ href, title }) {
  return (
    <Link
      href={href}
      className="group flex min-h-[96px] items-center justify-between gap-4 border border-[#d5d5d5] bg-white px-5 py-4 transition-colors hover:border-[#777] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black sm:min-h-[104px] sm:px-6"
    >
      <span className="text-sm font-bold uppercase leading-tight tracking-wide text-black sm:text-base">
        {title}
      </span>
      <SvgIcon
        name="chevronRight"
        className="inline-flex h-4 w-2.5 shrink-0 transition-transform duration-200 group-hover:translate-x-1 [&>svg]:size-full"
      />
    </Link>
  );
}
