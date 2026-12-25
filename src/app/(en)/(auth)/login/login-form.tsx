"use client";

import { useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeNext } from "@/lib/safe-next";

const messages: Record<number, string> = {
  401: "That email and password don't match.",
  429: "Too many tries. Wait five minutes and try again.",
  503: "Sign-in isn't set up yet. The site needs a database and a secret first.",
};

export function LoginForm() {
  const next = safeNext(useSearchParams().get("next"));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }).catch(() => null);
    if (response?.ok) return location.assign(next);
    setPending(false);
    setError(
      response ? (messages[response.status] ?? "Something went wrong. Try again.") : "Couldn't reach the site. Check your connection.",
    );
  }

  return (
    <form onSubmit={signIn} method="post" className="mt-10 grid gap-6">
      <div className="grid gap-2">
        <Label htmlFor="email" className="text-base">
          Email
        </Label>
        <Input id="email" name="email" type="email" autoComplete="username" required className="h-12 text-base md:text-base" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password" className="text-base">
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="h-12 text-base md:text-base"
        />
      </div>
      <p role="alert" className="text-destructive empty:hidden">
        {error}
      </p>
      <Button type="submit" disabled={pending} className="h-12 text-base">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
