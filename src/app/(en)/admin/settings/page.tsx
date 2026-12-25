import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/page-title";
import { siteGerman } from "@/features/content/german";
import { getSite } from "@/features/content/queries";
import { requireAdmin } from "@/lib/session";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { db } = await requireAdmin();
  const row = await db.siteSettings.findUnique({ where: { id: "site" }, select: { german: true } });
  return (
    <>
      <PageTitle title="Settings">Who the site says you are. Search engines and AI assistants read this too.</PageTitle>
      <SettingsForm site={await getSite()} german={siteGerman.safeParse(row?.german).data ?? null} />
    </>
  );
}
