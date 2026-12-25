import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/page-title";
import { getSite } from "@/features/content/queries";
import { requireAdmin } from "@/lib/session";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  return (
    <>
      <PageTitle title="Settings">Who the site says you are. Search engines and AI assistants read this too.</PageTitle>
      <SettingsForm site={await getSite()} />
    </>
  );
}
