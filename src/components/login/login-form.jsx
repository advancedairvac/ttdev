"use client";

import Link from "next/link";
import { useState } from "react";

import Input from "@/components/ui/input";
import LoadingOverlay from "@/components/ui/loading-overlay";

export default function LoginForm({ error, resetSuccess }) {
  const [pending, setPending] = useState(false);
  return (
    <form action="/api/auth/login" method="post" onSubmit={() => setPending(true)}
      className="mt-16 flex w-full flex-col gap-[7px] sm:mt-20 lg:mt-24">
      {error && <p role="alert" className="mb-3 text-sm text-red-600">{error === "invalid"
        ? "Invalid username or password, or your account is inactive."
        : "Unable to log in right now. Please try again."}</p>}
      {resetSuccess && <p role="status" className="mb-3 text-sm text-green-700">Your account details were updated. You can log in now.</p>}
      <Input variant="plain" id="username" name="username" type="text" placeholder="username or email"
        autoComplete="username" aria-label="Username or email" required disabled={pending}
        className="!min-h-[42px] !border-black !px-3 !py-2 placeholder:text-black focus:outline-none focus:ring-0" />
      <Input variant="plain" id="password" name="password" type="password" placeholder="password"
        autoComplete="current-password" aria-label="Password" required disabled={pending}
        className="!min-h-[42px] !border-black !px-3 !py-2 placeholder:text-black focus:outline-none focus:ring-0" />
      <button type="submit" disabled={pending} className={["mt-4 flex min-h-[38px] w-full items-center justify-center",
        "rounded-none border border-black bg-black px-4 py-2", "text-sm font-semibold text-white",
        "transition-colors duration-200", "hover:bg-neutral-800", "focus-visible:outline-none focus-visible:ring-2",
        "focus-visible:ring-black focus-visible:ring-offset-2", "disabled:cursor-not-allowed disabled:opacity-60"].join(" ")}>
        {pending && <LoadingOverlay label="Logging in" />}{pending ? "Logging in…" : "Log In"}
      </button>
      <p className="mt-5 text-sm text-black">Forgot{" "}
        <Link href="/forgot-username" className="underline underline-offset-2 hover:text-neutral-600">username</Link>
        {" "}or{" "}<Link href="/forgot-password" className="underline underline-offset-2 hover:text-neutral-600">password</Link>?
      </p>
    </form>
  );
}
