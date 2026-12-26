/**
 * The owner's LinkedIn posts about Anonify, edited into blog posts. Dates match the originals.
 * Image syntax: ![alt](src "WIDTHxHEIGHT caption")
 */
import { images, type SeedImage } from "./fallback";

const cover = (key: string): SeedImage | null => images.find((image) => image.key === key) ?? null;

export const series = {
  title: "Rebuilding Anonify",
  slug: "rebuilding-anonify",
  description: "Bringing an old redaction project back to life, in public.",
};

export const posts = [
  {
    slug: "journey-of-a-file-through-anonify",
    cover: cover("blog/anonify-journey.webp"),
    title: "The journey of a file through Anonify",
    excerpt: "Bring your own AI and streaming both shipped, 14 releases later. Here is the whole machine on one page.",
    publishedAt: "2026-09-29T02:05:38Z",
    seriesOrder: 3,
    topics: ["AI agents", "Privacy"],
    project: "anonify",
    body: `Two weeks ago I said the next things for Anonify were "bring your own AI" and "streaming". Both shipped, along with a lot more: v1.2 to v1.10 in 14 releases.

So this time, here is the whole machine on one page.

![Diagram of a file moving through Anonify: upload, sealing, extraction, detection, review, export, verification and download](/media/blog/anonify-journey.webp "1536x1024 The value you accepted is not in the file you downloaded.")

## The architecture in four letters

- **A, the source.** Your upload, sealed and never touched again.
- **B, normalised.** Every format turned into one shared language of pages and spans.
- **C, redactions.** AI suggestions and your decisions, kept apart on purpose.
- **D, the output.** A brand-new file built from A plus only what you accepted.

Before any file leaves, it is reopened and read the way an attacker would read it. If a value you accepted survived, there is no file and no link.

## New since last time

**25 AI providers.** That includes local ones such as Ollama and LM Studio, so your text can stay on your machine.

**Streaming and chunked encryption.** Memory stays flat, whatever the file size.

**Search, RegEx rules and Hush.** Hush is an assistant that can't change anything until you approve it.

**Mailboxes in, mailboxes out.** Upload a mailbox and get a redacted mailbox back.

## What is next

The first model benchmark, to test whether "regex first, model second" really saves tokens. I'll share the numbers either way.

Anonify is open source under Apache-2.0. [Try it, break it, star it](https://github.com/Anonify-v2-0/Anonify2.0).

*First shared [on LinkedIn](https://www.linkedin.com/feed/update/urn:li:activity:7510520135216947200/).*`,
  },
  {
    slug: "anonify-one-week-later",
    cover: cover("blog/anonify-workflow-anim.webp"),
    title: "Anonify, one week later",
    excerpt: "Four releases, six new formats and whole mailboxes. What shipped in the first week after the relaunch.",
    publishedAt: "2026-09-10T08:51:51Z",
    seriesOrder: 2,
    topics: ["Privacy", "Open source"],
    project: "anonify",
    body: `It has been almost a week since I revived Anonify, and it has been one of the most fun weeks of building I've had in a long time.

Yes, I burned through a lot of AI tokens. Every single one was worth it. The new version is far more powerful than v1, and it is slowly getting closer to what I always imagined: finished software, not just a side project.

A quick recap: Anonify is an open-source, AI-assisted document redaction tool. Upload a file, it suggests what looks sensitive, you decide, and the export actually removes it. It lives by one rule: AI proposes, the app applies, and only what a human accepted gets removed.

![Anonify in use: a document is uploaded, suggestions are accepted or rejected, and a redacted file is exported](/media/blog/anonify-workflow-anim.webp "1200x534 Upload, review what was proposed, export.")

## What shipped, v1.0 to v1.2

- **Six new formats.** PowerPoint, CSV, TSV, plain text, RTF and email, on top of PDF, Word, Excel and images.
- **Whole mailboxes.** Drop in an .mbox and every message becomes its own document in a batch. Decide once that a name is a colleague, and that decision carries across hundreds of emails.
- **Email attachments.** They are redacted as documents of their own, then put back into the message.
- **Anonymisation beyond black boxes.** Pick a method per category, keep consistent replacements for repeated values, and restore anything you applied.
- **Batch review.** Plus redaction reports you can export, and detection presets for names and contacts, payment numbers, credentials and more.
- **HTML emails become clean text before analysis.** Detection reads what a person actually sees.
- **Sturdier under the hood.** Parallel batch processing, paced and retried AI and OCR calls, honest failure messages, and automated releases with real changelogs.

Every export is still reopened and read the way an attacker would. If a redacted value survives, the export fails instead of shipping.

## What I'm working on next

**Bring your own AI.** Right now the contextual detection pass only runs through one gateway. Next you'll be able to plug in your own provider key, or a model running locally, so your document text never leaves your machine. For a privacy tool, that's how it should be.

**Streaming and chunked encryption.** Today every file is processed fully in memory at every stage. I'm moving the pipeline to chunked, authenticated encryption and streaming, so memory use stays bounded no matter how big the file is.

*Both have shipped since. The next post, [the journey of a file through Anonify](/blog/journey-of-a-file-through-anonify), shows how. First shared [on LinkedIn](https://www.linkedin.com/feed/update/urn:li:activity:7503736992015417344/).*`,
  },
  {
    slug: "bringing-anonify-back",
    cover: cover("covers/old-project.webp"),
    title: "A Sunday morning, a deployment warning",
    excerpt: "An email about a deprecated Node.js version, and the perfect excuse to resurrect an old project.",
    publishedAt: "2026-09-05T02:08:40Z",
    seriesOrder: 1,
    topics: ["Open source", "AI agents"],
    project: "anonify",
    body: `A Sunday morning. A deployment warning. And apparently, the perfect excuse to resurrect an old project.

I got an email warning me that a Node.js version used by one of my old projects was being deprecated. While checking what I had lying around, I stumbled back into Anonify, a tool for redacting personal details that I had built earlier.

I started reviewing the code. And then I realised how much the AI landscape had changed.

## A product of its time

Anonify was built for the GPT-3 and 3.5 era, when language models were expensive and traditional language processing still did most of the heavy lifting. It worked, but it was very much a product of its time.

So I decided not to let it become a relic.

## Meet Anonify 2.0

It is a ground-up successor with:

- AI-assisted contextual redaction
- Human review before anything is removed
- PDF, Word, Excel and image support
- Deterministic detection where AI isn't necessary
- Adversarial verification, to make sure redacted data is actually gone

I'm open-sourcing it because I want other people to build on it, break it, improve it, and have as much fun tinkering with documents as I had with the original.

There are open issues around benchmarking, labelled datasets, new document formats, non-English detection, accessibility and testing. A few are marked "help wanted" and "good first issue", so contributions are very welcome.

## Where's the live demo?

I'm currently running the infrastructure on a very sophisticated piece of enterprise technology called "Nabeel's bank account". It is undergoing aggressive cost optimisation.

For now, Anonify 2.0 is [ready to clone and run yourself](https://github.com/Anonify-v2-0/Anonify2.0).

Built with Claude Code, questionable amounts of coffee, and the stubborn belief that old projects sometimes deserve a second life.

*First shared [on LinkedIn](https://www.linkedin.com/feed/update/urn:li:activity:7501823586366541824/).*`,
  },
];
