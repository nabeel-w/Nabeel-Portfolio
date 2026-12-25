"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { strum } from "@/lib/sound";
import { run } from "@/lib/terminal";

const HELLO = ["You found the terminal. Type help."];

/** Opened from the footer or with the ` key. A native dialog, so focus and Escape work by themselves. */
export function Terminal() {
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState(HELLO);
  const router = useRouter();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = (event.target as Element | null)?.closest?.("input, textarea, select, [contenteditable=true]");
      if (event.key !== "`" || typing || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      dialog.current?.showModal();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    // The braces matter: newer browsers return a promise here, and React would take it for a clean-up function
    end.current?.scrollIntoView({ block: "nearest" });
  }, [lines]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = String(new FormData(form).get("command") ?? "").slice(0, 200);
    form.reset();
    const reply = run(input);
    setLines(reply.clear ? [] : [...lines, `> ${input}`, ...reply.lines].slice(-200));
    if (/^\s*strum\b/i.test(input)) strum();
    if (reply.go) router.push(reply.go);
    if (reply.go || reply.close) dialog.current?.close();
  };

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="text-link cursor-pointer">
        Terminal
      </button>
      <dialog
        ref={dialog}
        aria-label="Terminal"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="m-auto w-[min(40rem,92vw)] border border-accent-ink bg-background text-foreground backdrop:bg-ink/80"
      >
        <div className="p-5">
          <div role="log" tabIndex={0} aria-label="Output" className="h-64 overflow-y-auto wrap-break-word whitespace-pre-wrap">
            {lines.map((line, i) => (
              <p key={i} className={line.startsWith(">") ? "text-accent-ink" : undefined}>
                {line}
              </p>
            ))}
            <div ref={end} />
          </div>
          <form onSubmit={submit} className="mt-4 flex items-center gap-3 border-t pt-4">
            <label htmlFor="command" className="text-accent-ink">
              &gt;<span className="sr-only">Command</span>
            </label>
            <input
              id="command"
              name="command"
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="h-11 grow bg-transparent text-base outline-none"
            />
          </form>
        </div>
      </dialog>
    </>
  );
}
