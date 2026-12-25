<p align="center">
  <img src="docs/card.png" alt="I build software that has to be right. Nabeel Wasif, software engineer, as a low-poly character in a long black coat with a guitar" width="840">
</p>

# There is no template

This is my portfolio. I could have picked a nice theme and been done in an afternoon. Instead I turned myself into an arcade character, taught the rain five languages, and gave the whole thing a Postgres database.

I'm [Nabeel](https://www.linkedin.com/in/nabeelwasif): software engineer from Kolkata, next stage Ilmenau, Germany. I play guitar. The curls are real. The coat is aspirational.

## Things to poke

- **Move your pointer over the character.** He is code underneath. Aren't we all.
- **Read the rain.** It's Bengali, Urdu, Hindi, English, German and curly brackets. The German is still loading.
- **Look at the logo.** Curly hair, beard, and a redaction bar over the eyes. I build [a redaction tool](https://github.com/Anonify-v2-0/Anonify2.0), so I redacted myself first.
- **Open a blog post.** The lights come on. You were promised a white room, and it is much easier to read in.

## Take the green pill

You need Node 24 and pnpm.

```bash
pnpm install
pnpm dev
```

That's all of it. With no database the site runs on the content in `src/content`, so you can look around without signing up for anything.

To run it with a real database:

```bash
cp .env.example .env.local   # add a Neon connection string
pnpm db:deploy               # create the tables
pnpm db:seed                 # fill them, never overwriting what is there
pnpm db:german               # add the German texts where there are none
pnpm admin:create            # make yourself a login
```

## What's under the coat

| Part           | Choice                           | Why                                                                           |
| -------------- | -------------------------------- | ----------------------------------------------------------------------------- |
| Framework      | Next.js 16, React 19, TypeScript | Pages are static until something changes                                      |
| Data           | Prisma and Neon Postgres         | Content deserves better than a JSON file                                      |
| Media          | Private Vercel Blob              | No public bucket. Files leave through `/media` or not at all                  |
| Looks          | Tailwind and shadcn/ui           | I have opinions, but not about resetting buttons                              |
| Rain and depth | three.js, no wrapper             | One canvas, loaded after the page is readable                                 |
| Tests          | Vitest                           | "Software that has to be right" is a bold headline to put on an untested site |

The character is a flat picture with a depth map. The shader shifts near parts more than far ones, so he turns slightly as you move. If you prefer reduced motion, are saving data, or have no WebGL, you get the still picture and miss nothing important.

## Commands

| Command                                    | What it does                                                         |
| ------------------------------------------ | -------------------------------------------------------------------- |
| `pnpm dev`                                 | Runs the site at localhost:3000                                      |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | Tell me I'm wrong, in three different ways                           |
| `pnpm build`                               | Production build                                                     |
| `pnpm art:build`                           | Rebuilds web images, the depth map and icons from `assets/`          |
| `pnpm backup:restore 2026-12-26`           | Shows a nightly backup, and with `--write` puts back what is missing |
| `pnpm media:push`                          | Copies the starting blog images to the Blob store                    |

## House rules

1. No video. Images and small GIFs only. Your data plan has done nothing wrong.
2. No sound unless you ask for it.
3. Reading pages are for reading. Nothing rains on a paragraph.
4. Every fact is a real one. If a date isn't settled, the site doesn't guess.

## Where it stands

Working now: the home page, case studies, the blog, share cards, RSS, sitemap, structured data and [`llms.txt`](src/app/llms.txt/route.ts), for the machines that read before the humans do.

And the admin panel, at `/admin`: a rich text editor where you can paste a screenshot straight into a post, drafts that stay drafts, and old versions for when I was wrong. There is no sign-up page. If you find one, please tell me.

Still in the training programme: analytics, a contact form and optional sound. It's all in the [issues](https://github.com/nabeel-w/Nabeel-Portfolio/issues).

## Credits

[Special Elite](src/app/fonts/LICENSE-SpecialElite.txt) by Astigmatic (Apache 2.0) and [Courier Prime](src/app/fonts/OFL-CourierPrime.txt) (SIL Open Font License) do the typing. The character art was generated with ChatGPT from photos of me, who has never stood that confidently in his life.

Borrow ideas from the code freely. Please don't borrow my face.
