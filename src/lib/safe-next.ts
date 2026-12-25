/** Only ever returns a page inside the admin, so a crafted login link can't send anyone to another site. */
export function safeNext(next: string | null): string {
  if (!next) return "/admin";
  try {
    const url = new URL(next, "http://local.test");
    const inside = /^\/(admin|preview)(\/|$)/.test(url.pathname);
    return url.origin === "http://local.test" && inside ? url.pathname + url.search : "/admin";
  } catch {
    return "/admin";
  }
}
