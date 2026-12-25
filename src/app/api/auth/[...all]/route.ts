import { getAuth } from "@/lib/auth";

const handler = (request: Request) => getAuth()?.handler(request) ?? new Response("Sign-in is not configured", { status: 503 });

export { handler as GET, handler as POST };
