import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/page-title";
import { siteGerman } from "@/features/content/german";
import { getSite } from "@/features/content/queries";
import { connectedAddress, gmailReady } from "@/features/mail/gmail";
import { pages } from "@/i18n/pages";
import { requireAdmin } from "@/lib/session";
import { MailPanel } from "./mail-panel";
import { type HomeCard, SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };

const card = ({ home, siteTitle }: (typeof pages)["en"]) => ({ headline: home.headline, title: siteTitle, text: home.description });
const home: HomeCard = { en: card(pages.en), de: card(pages.de) };

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  const { db } = await requireAdmin();
  const [row, address, { mail }] = await Promise.all([
    db.siteSettings.findUnique({ where: { id: "site" }, select: { german: true } }),
    connectedAddress(db),
    searchParams,
  ]);
  return (
    <>
      <PageTitle title="Settings">Who the site says you are. Search engines and AI assistants read this too.</PageTitle>
      <SettingsForm site={await getSite()} german={siteGerman.safeParse(row?.german).data ?? null} home={home} />
      <MailPanel address={address} ready={gmailReady()} result={typeof mail === "string" ? mail : undefined} />
    </>
  );
}
