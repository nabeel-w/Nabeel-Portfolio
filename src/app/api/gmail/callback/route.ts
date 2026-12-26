import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connect, gmailReady } from "@/features/mail/gmail";
import { requireAdmin } from "@/lib/session";

/** Where Google sends the owner back to after they allowed, or refused, sending mail. */
export async function GET(request: Request) {
  const { db, user } = await requireAdmin();
  const { searchParams } = new URL(request.url);
  const jar = await cookies();
  const state = jar.get("gmail_state")?.value;
  jar.delete("gmail_state");
  const code = searchParams.get("code");
  let result = "refused";
  // The state proves this browser asked for it, so nobody can slip their own mailbox in
  if (gmailReady() && code && state && searchParams.get("state") === state)
    result = await connect(db, user.id, code).then(
      () => "connected",
      (error) => {
        console.error("Gmail not connected", error);
        return "failed";
      },
    );
  redirect(`/admin/settings?mail=${result}#mail`);
}
