import { redirect } from "next/navigation";

import AppFooter from "@/components/layout/app-footer";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import LoginForm from "@/components/login/login-form";
import { getAuthenticatedUser } from "@/lib/auth";

export const metadata = {
  title: "Login",
  description: "Advanced Tech Tracker login page.",
};

export default async function LoginPage({ searchParams }) {
  const user = await getAuthenticatedUser();
  if (user) redirect("/dashboard");

  const params = await searchParams;
  return (
    <div className="flex min-h-screen w-full flex-col bg-white text-black">
      <main className="flex flex-1 flex-col px-5 pt-5 lg:px-23 lg:pt-10">
        <div className="flex w-full flex-1 flex-col">
          <Breadcrumbs items={[{ label: "Tech Tracker", href: "/" }]} currentPage="Login" />
          <section className="flex w-full max-w-2xl flex-1 flex-col lg:mx-auto">
            <h1 className="max-w-[650px] text-[22px] font-semibold leading-[1.3] sm:text-[26px] lg:text-[28px]">
              Precision, productivity, profitability: Advanced.
            </h1>
            <LoginForm error={params?.error} resetSuccess={params?.reset === "success"} />
          </section>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
