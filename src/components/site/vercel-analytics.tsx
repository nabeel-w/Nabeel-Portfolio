"use client";

import { Analytics, type BeforeSend } from "@vercel/analytics/next";

/** Promised on /privacy: people who ask not to be counted are not counted. Vercel's script doesn't check this itself. */
export const unlessAskedNotTo: BeforeSend = (event) => {
  const { doNotTrack, globalPrivacyControl } = navigator as Navigator & { globalPrivacyControl?: boolean };
  return doNotTrack === "1" || globalPrivacyControl ? null : event;
};

/** Fills the Analytics tab on Vercel. It has to be switched on there once, or the script is missing. */
export function VercelAnalytics() {
  return <Analytics beforeSend={unlessAskedNotTo} />;
}
