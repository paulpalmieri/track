import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex min-h-dvh flex-col items-center px-4 pt-20">
      <Logo className="size-12" />
      <h1 className="mt-4 mb-4 text-2xl font-light tracking-tight">Sign in to track</h1>
      <div className="box w-full max-w-[340px] bg-bg-subtle p-4">
        <Suspense fallback={<LoginForm />}>
          {searchParams.then((sp) => (
            <LoginForm next={typeof sp.next === "string" ? sp.next : undefined} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}
