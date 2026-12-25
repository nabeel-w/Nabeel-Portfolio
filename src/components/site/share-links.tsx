"use client";

import { useUi } from "@/i18n/provider";
import { CopyButton } from "./copy-button";

export function ShareLinks({ url }: { url: string }) {
  const { share } = useUi();
  return (
    <p className="mt-14 flex flex-wrap gap-x-7 gap-y-3">
      <CopyButton read={() => url} className="text-link">
        {share.copy}
      </CopyButton>
      <a className="text-link" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} rel="noopener">
        {share.linkedin}
      </a>
    </p>
  );
}
