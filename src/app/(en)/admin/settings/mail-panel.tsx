"use client";

import { useState, useTransition } from "react";
import { GmailLogo } from "@/components/brand/brand-icon";
import { Button } from "@/components/ui/button";
import { connectGmail, disconnectGmail, testGmail } from "@/features/admin/actions";

const results: Record<string, string> = {
  connected: "Connected. Send yourself a test to be sure.",
  refused: "Not connected. Google didn't get your permission, so try again.",
  failed: "Not connected. Google didn't accept the request. Check the ID and secret in Vercel, and tick the box for sending email.",
};

export function MailPanel({ address, ready, result }: { address: string | null; ready: boolean; result?: string }) {
  const [status, setStatus] = useState((result && results[result]) ?? "");
  const [busy, start] = useTransition();
  const run = (action: () => Promise<string>) => () =>
    start(async () => setStatus(await action().catch(() => "That didn't work. Try again in a moment.")));
  const button = "h-11 px-4 text-base";
  return (
    <section id="mail" aria-labelledby="mail-title" className="mt-14 grid max-w-[42rem] gap-5 border-t pt-8">
      <h2 id="mail-title" className="flex items-center gap-3 text-xl">
        <GmailLogo className="h-6 w-8 shrink-0" />
        Email for the contact form
      </h2>
      <p className="text-muted-foreground">
        {address
          ? `Sent from ${address}. You get every new message there, and the person who wrote gets a thank-you with your waving character.`
          : ready
            ? "Connect your Gmail to get new messages by email and to thank the people who write. The site may only send. It can't read your mail."
            : "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel and deploy again, then you can connect your Gmail here."}
      </p>
      {ready && (
        <div className="flex flex-wrap gap-3">
          {address && (
            <Button type="button" className={button} disabled={busy} onClick={run(testGmail)}>
              Send me a test
            </Button>
          )}
          <form action={connectGmail}>
            <Button type="submit" variant={address ? "outline" : "default"} className={button}>
              {address ? "Connect again" : "Connect Gmail"}
            </Button>
          </form>
          {address && (
            <Button type="button" variant="outline" className={button} disabled={busy} onClick={run(disconnectGmail)}>
              Disconnect
            </Button>
          )}
        </div>
      )}
      <p role="status">{busy ? "One moment…" : status}</p>
    </section>
  );
}
