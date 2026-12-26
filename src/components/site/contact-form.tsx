"use client";

import { type ComponentProps, useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocale, useUi } from "@/i18n/provider";
import { sendMessage } from "@/features/contact/actions";

export function ContactForm() {
  const locale = useLocale();
  const text = useUi().contact;
  const [state, action, pending] = useActionState(sendMessage, null);
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLParagraphElement>(null);
  const started = useRef<number>(null);
  const seconds = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state?.ok) done.current?.focus();
    else if (state?.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  if (state?.ok)
    return (
      <p ref={done} tabIndex={-1} role="status" className="max-w-[30rem] text-xl text-accent-ink outline-none">
        {state.message}
      </p>
    );

  const field = (name: "name" | "email" | "message") => {
    const error = state?.errors?.[name];
    return {
      shell: { name, error },
      control: {
        id: `contact-${name}`,
        name,
        placeholder: text.hints[name],
        defaultValue: state?.values?.[name],
        "aria-invalid": error ? (true as const) : undefined,
        "aria-describedby": error ? `contact-${name}-error` : undefined,
      } satisfies ComponentProps<"input">,
    };
  };
  const [name, email, message] = [field("name"), field("email"), field("message")];

  return (
    <form
      ref={form}
      action={action}
      noValidate
      onFocus={() => (started.current ??= performance.now())}
      onSubmit={() => {
        if (seconds.current && started.current !== null) seconds.current.value = ((performance.now() - started.current) / 1000).toFixed(1);
      }}
      className="grid max-w-[34rem] gap-6"
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <Shell label={text.name} {...name.shell}>
          <Input autoComplete="name" className="h-12 text-base md:text-base" {...name.control} />
        </Shell>
        <Shell label={text.email} {...email.shell}>
          <Input type="email" autoComplete="email" className="h-12 text-base md:text-base" {...email.control} />
        </Shell>
      </div>
      <Shell label={text.message} {...message.shell}>
        <Textarea rows={5} className="min-h-32 text-base md:text-base" {...message.control} />
      </Shell>
      <input type="hidden" name="locale" value={locale} />
      <input ref={seconds} type="hidden" name="seconds" />
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <Button type="submit" disabled={pending} className="h-13 px-7 pt-1 font-display text-lg">
          {pending ? text.sending : text.send}
        </Button>
        <p role="status">{!pending && state?.message}</p>
      </div>
    </form>
  );
}

function Shell({ label, name, error, children }: { label: string; name: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={`contact-${name}`} className="text-base">
        {label}
      </Label>
      {children}
      {error && (
        <p id={`contact-${name}-error`} className="text-[0.9375rem] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
