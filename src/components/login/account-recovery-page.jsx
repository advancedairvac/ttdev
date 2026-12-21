import Link from "next/link";

import AppFooter from "@/components/layout/app-footer";
import Breadcrumbs from "@/components/ui/breadcrumbs";

export default function AccountRecoveryPage({ title, heading, description, children }) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-white text-black">
      <main className="flex flex-1 flex-col px-5 pt-5 lg:px-23 lg:pt-10">
        <div className="flex w-full flex-1 flex-col">
          <Breadcrumbs items={[{ label: "Tech Tracker", href: "/" }]} currentPage={title} />
          <section className="flex w-full max-w-2xl flex-1 flex-col lg:mx-auto">
            <p className="text-[22px] font-semibold leading-[1.3] sm:text-[26px] lg:text-[28px]">
              Precision, productivity, profitability: Advanced.
            </p>
            <div className="mt-16 w-full sm:mt-20 lg:mt-24">
              <h1 className="text-lg font-semibold">{heading}</h1>
              {description && <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>}
              {children}
              <Link href="/login" className="mt-5 inline-block text-sm underline underline-offset-2 hover:text-neutral-600">
                Return to login
              </Link>
            </div>
          </section>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
