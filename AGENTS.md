<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project notes

- Content reads go through `src/features/content/queries.ts` (`"use cache"` with tags from `tags.ts`). Every write must call `invalidate`.
- Prisma stays on 7.x until Better Auth supports 8. After a migration run `pnpm db:generate`.
- Media goes through `src/features/media/storage.ts` and is served by `/media/[...key]`. The Blob store is private: never expose its URLs. Keys are immutable, so changed content needs a new key.
- Two themes: dark by default, `.room` for pages people read. Use the colour tokens in `globals.css`, not raw values.
- The uploaded CV lives under `/media/cv/` (`src/lib/cv.ts`) and is cached for minutes, not a year, so a removed one is gone. Its type is read from the content (`features/media/document.ts`).
- No video. Animated WebP is named `*-anim.webp` with a `*-still.webp` beside it for reduced motion.
- `tmp/` holds the owner's photos and must never be committed.
- Every admin page and every export of `features/admin/actions.ts` starts with `requireAdmin()`. `proxy.ts` is only a shortcut. The access test fails if an action forgets.
- Post bodies are Markdown. The editor (`components/admin/rich-text.tsx`) may only offer what Markdown can store, and `editor.test.tsx` proves existing posts survive a round trip.
- Two languages: English at the root, German under `/de`, each with its own root layout (`app/(en)`, `app/(de)`). Page bodies live once in `src/views` and take a `locale`. Texts are in `src/i18n` (`ui.ts` for client components, `pages.ts` for the server); build addresses with `localPath`.
- German content is JSON beside the English fields (`features/content/german.ts`). A post or project without a complete German version links to the English page. German uses "du".
- Quotes that start with `[!NOTE]`, `[!TIP]` or `[!WARNING]` become boxes (`src/lib/callouts.ts`). Topics and series are saved with the post, and `savePost` removes the ones nothing uses any more.
- `components/admin/share-preview.tsx` shows how a link looks in other apps, following the form around it. Its picture comes from `/admin/card`, which draws unsaved words with the same `shareCard` as `/og`.
- Spam checks for the contact form are plain rules in `src/features/contact/spam.ts`. A flagged message is saved with `source` starting with `spam: `, sends no email and is deleted after 30 days. A new rule needs a real message that must still get through in `spam.test.ts`.
- Contact emails go through the owner's Gmail (`src/features/mail`), connected under Settings with send-only permission. The thank-you letter must never repeat what a visitor typed, because anyone can enter anyone's address. Mail failures are counted as errors and never break the form.
- Mermaid diagrams (```mermaid blocks) are drawn on the server by `src/lib/diagram.ts` and coloured by `.diagram` in `globals.css`. Readers never download Mermaid. Only the admin editor loads it in the browser.
- Visits are saved only through `recordEvent`, which skips opt-outs, bots and anything but the live site. If it stores something new, update `/privacy` in the same change. Vercel Web Analytics (`components/site/vercel-analytics.tsx`) counts beside it, on public pages of the live site only, and `unlessAskedNotTo` keeps the Do Not Track promise there.
- Server errors are counted by `src/instrumentation.ts` in `AnalyticsDailyDim` (`dim: "error"`), never with anything a visitor typed. The nightly job also saves a content backup (`features/health/backup.ts`). A new table must go on its `SAVED` or `LEFT_OUT` list, which a test checks. `watch.yml` asks `/api/health` once a day.
- Browser tests live in `e2e/` and run on the production build (`pnpm build`, then `pnpm test:e2e`). They must never write, because local runs share the live database.
- The splash (`components/site/splash.tsx`) is a strip that runs over the hero for about a second. It starts hidden in the HTML, an inline script reveals it and CSS takes it away. Nothing may wait for it.
- Whole cards are links: the title's link is stretched over the nearest `relative` box (`wholeCard` in `views/home.tsx`). Other links and buttons inside need `z-10`.
- Side-by-side layouts start at `lg`. Below that they stack. Browser tests check 320 to 800px for anything cut off.
- `site.bio` is in the first person. Search engines and AI assistants get `siteDescription` from `i18n/pages.ts` instead.
- Accounts are made by `pnpm admin:create` only. Never enable sign-up.
- The site must build with no environment variables at all. CI checks this.
