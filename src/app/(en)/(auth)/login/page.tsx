import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site/header";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <div className="room min-h-dvh">
      <SiteHeader />
      <main className="wrap max-w-lg pt-12 pb-24 sm:pt-20">
        <h1 className="text-title">Sign in</h1>
        <Suspense>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
