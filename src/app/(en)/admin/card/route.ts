import { shareCard } from "@/features/seo/share-card";
import { requireAdmin } from "@/lib/session";

/** The share picture for words that aren't saved yet. */
export async function GET(request: Request) {
  await requireAdmin();
  const asked = new URL(request.url).searchParams;
  const card = shareCard({ title: (asked.get("title") ?? "").slice(0, 200), note: (asked.get("note") ?? "").slice(0, 200) });
  card.headers.set("Cache-Control", "private, no-store");
  return card;
}
