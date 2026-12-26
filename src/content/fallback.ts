/**
 * Starting content. `pnpm db:seed` loads it into the database, and the site renders it directly
 * when no database is configured. Every fact comes from the owner's LinkedIn, GitHub or repositories.
 */
export type SeedTech = { name: string; slug: string; group: "LANGUAGE" | "FRONTEND" | "BACKEND" | "DATA" | "AI" | "INFRA" };

export const technologies: SeedTech[] = [
  { name: "TypeScript", slug: "typescript", group: "LANGUAGE" },
  { name: "Python", slug: "python", group: "LANGUAGE" },
  { name: "Next.js", slug: "nextjs", group: "FRONTEND" },
  { name: "React", slug: "react", group: "FRONTEND" },
  { name: "Node.js", slug: "nodejs", group: "BACKEND" },
  { name: "Flask", slug: "flask", group: "BACKEND" },
  { name: "PostgreSQL", slug: "postgresql", group: "DATA" },
  { name: "Prisma", slug: "prisma", group: "DATA" },
  { name: "LLM agents", slug: "llm-agents", group: "AI" },
  { name: "spaCy", slug: "spacy", group: "AI" },
  { name: "Docker", slug: "docker", group: "INFRA" },
  { name: "Google Cloud", slug: "google-cloud", group: "INFRA" },
  { name: "MongoDB", slug: "mongodb", group: "DATA" },
  { name: "Redis", slug: "redis", group: "DATA" },
  { name: "SQLite", slug: "sqlite", group: "DATA" },
  { name: "Bun", slug: "bun", group: "BACKEND" },
];

export const site = {
  name: "Nabeel Wasif",
  role: "Software Engineer",
  location: "Kolkata, India",
  bio: "I'm a full-stack software engineer from Kolkata, India. I work at Citizen Techies, building a project management platform for home builders with AI agents alongside the team, and I maintain Anonify, an open-source document redaction tool. I'm moving to Ilmenau, Germany, for the Research in Computer and Systems Engineering master's at TU Ilmenau.",
  availability: null as string | null,
  cvUrl: null as string | null,
  socials: [
    { label: "GitHub", url: "https://github.com/nabeel-w" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/nabeelwasif" },
    { label: "X", url: "https://x.com/wasif95026" },
  ],
};

export type SeedImage = { key: string; width: number; height: number; alt: string; still: string | null };

const workflow: SeedImage = {
  key: "blog/anonify-workflow-anim.webp",
  width: 1200,
  height: 534,
  alt: "Anonify in use: suggestions are reviewed and a redacted file is exported",
  still: "blog/anonify-workflow-still.webp",
};
const journey: SeedImage = {
  key: "blog/anonify-journey.webp",
  width: 1536,
  height: 1024,
  alt: "Diagram of a file moving through Anonify, from upload to verified download",
  still: null,
};
const illustration = (name: string, alt: string): SeedImage => ({
  key: `covers/${name}.webp`,
  width: 1536,
  height: 1024,
  alt,
  still: null,
});
const anonifyCover = illustration(
  "anonify",
  "Illustration: the low-poly character draws a black bar across a line of a huge glowing document, and green letters fall off it like dust",
);
const codeSpaceCover = illustration(
  "code-space",
  "Illustration: the low-poly character plays an arcade cabinet whose screen shows glowing lines of code",
);
const tapupCover = illustration("tapup", "Illustration: files fly from the low-poly character into an amber folder, each with a green tag");
const assessorCover = illustration(
  "assessor-agent",
  "Illustration: the low-poly character checks a list with a magnifying glass, beside a safe with the Assessor Agent icon",
);
const originalCover = illustration(
  "anonify-original",
  "Illustration: the first Anonify logo, a hooded shield, stands on a plinth like a museum piece while the low-poly character looks back at it",
);
const agentCover = illustration(
  "agent-asks",
  "Illustration: a small robot holds up a document with one green line, and the low-poly character reaches for a green button",
);
const oldProjectCover = illustration(
  "old-project",
  "Illustration: the low-poly character lifts an old computer with a green warning sign out of a wooden chest, coffee in hand",
);
export const images = [
  workflow,
  journey,
  anonifyCover,
  codeSpaceCover,
  tapupCover,
  assessorCover,
  originalCover,
  agentCover,
  oldProjectCover,
];

export const projects = [
  {
    slug: "anonify",
    title: "Anonify 2.0",
    cover: anonifyCover as SeedImage | null,
    tagline: "Redaction that actually removes the data",
    summary: "An open-source tool that finds sensitive details in documents, lets a person decide, and removes them for good.",
    role: "Creator and maintainer",
    startedAt: "2026-09-01",
    endedAt: null,
    stage: "LIVE" as const,
    repoUrl: "https://github.com/Anonify-v2-0/Anonify2.0",
    liveUrl: null,
    technologies: ["typescript", "nextjs", "postgresql", "prisma", "llm-agents", "docker"],
    body: `## The problem

Drawing a black box over a name does not remove it. The text is often still in the file, waiting for someone to select it, search for it or open the document in another program.

## The rule it follows

AI proposes, the application applies, and only what a person accepted is removed.

You upload a file. Anonify suggests what looks sensitive, you accept or reject each suggestion, and it writes a new document without the parts you accepted. The original is sealed on upload and never changed.

![Anonify in use: suggestions are reviewed and a redacted file is exported](/media/blog/anonify-workflow-anim.webp "1200x534 Upload, review what was proposed, export.")

## How it works

1. **Source.** The uploaded file is encrypted and left alone.
2. **Normalised.** Every format becomes one shared model of pages and text spans.
3. **Redactions.** Suggestions and human decisions are recorded separately.
4. **Output.** A new file is built from the source and the accepted decisions only.

\`\`\`mermaid
flowchart LR
  accTitle: The path of a file through Anonify
  A[Your file, sealed] --> B[Pages and text]
  B --> C[AI suggests]
  C --> D{You accept?}
  D -->|yes| E[Left out of the new file]
  D -->|no| F[Stays as it is]
  E --> G[Read again like an attacker]
  F --> G
  G --> H[Download]
\`\`\`

Patterns such as phone numbers are found with ordinary rules first. The language model is used only where context matters, which keeps cost down and results predictable.

Each format gets its own treatment. A Word file is edited in place so its styles survive. A PDF page with redactions is rebuilt from pixels, because there is no safe way to paint over text in a PDF. A mailbox is split into messages, reviewed, and put back together.

## Trust, then check

Before anything can be downloaded, the finished file is reopened and read the way an attacker would read it. If a removed value is still there, the export fails.

## Where it stands

It handles PDF, Word, Excel, PowerPoint, email, whole mailboxes, CSV, plain text, rich text and images. You can bring your own AI provider, including models that run entirely on your machine. It is Apache-2.0 licensed and runs from a published Docker image.`,
  },
  {
    slug: "assessor-agent",
    title: "Assessor Agent",
    cover: assessorCover,
    tagline: "AI help for evidence that can't leave the building",
    summary:
      "A security assessment assistant that runs on your own computer, keeps everything encrypted and leaves every decision to a person.",
    role: "Main developer",
    startedAt: "2026-12-01",
    endedAt: null,
    stage: "BUILDING" as const,
    repoUrl: "https://github.com/uprez-net/assessor-agent",
    liveUrl: null,
    technologies: ["typescript", "bun", "sqlite", "react", "llm-agents"],
    body: `## The problem

An IRAP assessor checks whether an organisation meets the Australian government's security controls. That means reading piles of evidence, matching it to hundreds of controls and chasing whatever is missing.

AI could help with the reading. But the evidence is often too sensitive to send to an online service, and an assessor has to be able to explain every decision later.

## The rule it follows

The model proposes. Only the assessor decides, and nothing that hasn't been reviewed is exported.

\`\`\`mermaid
flowchart LR
  accTitle: How a piece of evidence becomes a decision
  A[Evidence, encrypted] --> B[Fixed rules find gaps]
  B --> C[Local model proposes]
  C --> D{Is the quote really there?}
  D -->|no| E[Held back]
  D -->|yes| F{Assessor decides}
  F --> G[Signed record]
\`\`\`

## How it works

- **It stays on your computer.** It works without internet and talks only to the model you choose. By default that model runs on hardware you trust.
- **Everything is encrypted on disk.** That includes file names and the search index, and there is no switch to turn it off.
- **Rules come first.** Missing evidence, old documents and broken references are found by ordinary code. The model is only used where something has to be read and understood.
- **Files are treated as hostile.** Each one is opened in a separate process with no network, and that process is stopped if it takes too long or too much memory.
- **Every action is recorded.** The log is chained and signed, so a later change shows.

## Where it stands

It is an early version and still changing quickly. It runs in the terminal on Linux, macOS and Windows, and there is an optional desktop app with the same engine. The code is public.

It has not been certified or independently reviewed, and it is not connected to the Australian Signals Directorate, which runs the IRAP program.`,
  },
  {
    slug: "tapup",
    title: "TapUp",
    cover: tapupCover,
    tagline: "Files that tag themselves",
    summary: "A place to drop your files, where each one gets its own tags so you can find it again by what it is about.",
    role: "Developer",
    startedAt: "2024-12-01",
    endedAt: "2025-01-01",
    stage: "SHIPPED" as const,
    repoUrl: "https://github.com/nabeel-w/TapUp-Next",
    liveUrl: null,
    technologies: ["typescript", "nextjs", "google-cloud", "redis", "postgresql"],
    body: `## The problem

Files pile up faster than anyone sorts them. A month later you remember what a document was about, but not what you called it.

## The idea

Drop a file in, and TapUp tags it for you. Then you find it by typing either its name or what it is about.

\`\`\`mermaid
flowchart LR
  accTitle: The path of a file through TapUp
  A[Your browser] -->|uploads directly| B[Cloud storage]
  B -->|sends a message| C[Tagging service]
  C --> D[Cache]
  D -->|once a day| E[Database]
  D --> F[Search by name or tag]
\`\`\`

## How it works

- **The server never carries the file.** It hands your browser a link that works for 15 minutes, and the upload goes straight to Google Cloud Storage.
- **Nobody waits for the tags.** When a file lands, the storage sends a message. A separate service picks out the keywords and reports back.
- **Quick first, safe later.** New details go into a Redis cache, so they show up at once. A daily job copies them to PostgreSQL.
- **Other programs can use it too.** You can make your own API keys, and there is a [small package on npm](https://www.npmjs.com/package/tapup-wrapper-client) for uploading from code.

## The tricky part

For a day, the newest details exist only in the cache. So the daily job keeps a list of what it has already copied, and nothing is copied twice.`,
  },
  {
    slug: "code-space",
    title: "CodeSpace",
    cover: codeSpaceCover,
    tagline: "Write and run code in the browser",
    summary: "An online coding sandbox that runs code people submit, inside a container with every language runtime it needs.",
    role: "Creator",
    startedAt: "2023-07-01",
    endedAt: "2024-09-01",
    stage: "SHIPPED" as const,
    repoUrl: "https://github.com/nabeel-w/Code-Space",
    liveUrl: null,
    technologies: ["nodejs", "react", "mongodb", "docker", "google-cloud"],
    body: `## The problem

I wanted a page where you can type some code, press a button and see what it does. Behind that page, the server needs a working setup for every language it offers.

## How it works

You sign in, pick Python, C, C++, JavaScript or PHP, and run your code. What you ran is saved to your account, so you can come back to it.

Each language takes its own path. Python code goes straight to the interpreter. C and C++ are written to a file, compiled, started and cleaned up again. Whatever the program prints comes back to the page, and so do its errors.

## What changed later

All those languages made the first version hard to host. A year later I packed the application and everything it needs into one Docker image and deployed it to Google Cloud. The same container ran on my laptop and in the cloud, with nothing to install by hand.

## What I would do differently

Every program ran inside the same container, without a time limit. Today I would give each run its own small box that closes after a few seconds.

## What I learned

Building it taught me how a server starts and controls other processes, and how much setup a container can take away.`,
  },
  {
    slug: "anonify-original",
    title: "Anonify, the original",
    cover: originalCover,
    tagline: "The prototype that made version two necessary",
    summary: "A PDF redaction tool built with classic language processing, and the reason Anonify 2.0 exists.",
    role: "Creator, with a team of four",
    startedAt: "2024-12-01",
    endedAt: "2025-03-01",
    stage: "RETIRED" as const,
    repoUrl: "https://github.com/nabeel-w/Anonify",
    liveUrl: null,
    technologies: ["python", "flask", "react", "spacy", "docker"],
    body: `## What it did

The first Anonify found personal details in PDFs using spaCy's named entity recognition, with adjustable redaction levels. It had a React front end and a Flask back end, shipped together in Docker.

## Why I rebuilt it

It was designed when language models were expensive and traditional language processing did most of the work. A deprecation email brought me back to the code in 2026, and I saw how much had changed. I started again from the ground up.

[Read about Anonify 2.0](/work/anonify).`,
  },
];

export const milestones = [
  {
    kind: "EDUCATION" as const,
    title: "M.Sc. Research in Computer and Systems Engineering",
    organisation: "TU Ilmenau",
    city: "Ilmenau",
    country: "Germany",
    latitude: 50.6837,
    longitude: 10.9193,
    remote: false,
    startedAt: null,
    endedAt: null,
  },
  {
    kind: "WORK" as const,
    title: "Software Engineer",
    organisation: "Citizen Techies",
    city: "Kolkata",
    country: "India",
    latitude: 22.5726,
    longitude: 88.3639,
    remote: true,
    startedAt: "2025-09-01",
    endedAt: null,
  },
  {
    kind: "WORK" as const,
    title: "Full Stack Developer",
    organisation: "BreadButter",
    city: "Kolkata",
    country: "India",
    latitude: 22.5726,
    longitude: 88.3639,
    remote: true,
    startedAt: "2025-08-01",
    endedAt: "2025-09-01",
  },
  {
    kind: "WORK" as const,
    title: "Associate Software Developer",
    organisation: "Struxo",
    city: "Kolkata",
    country: "India",
    latitude: 22.5726,
    longitude: 88.3639,
    remote: true,
    startedAt: "2025-02-01",
    endedAt: "2025-08-01",
  },
  {
    kind: "WORK" as const,
    title: "SDE Intern",
    organisation: "Jobgenix",
    city: "Kolkata",
    country: "India",
    latitude: 22.5726,
    longitude: 88.3639,
    remote: true,
    startedAt: "2024-12-01",
    endedAt: "2025-02-01",
  },
  {
    kind: "EDUCATION" as const,
    title: "B.E. Computer Science",
    organisation: "Techno India University",
    city: "Kolkata",
    country: "India",
    latitude: 22.5726,
    longitude: 88.3639,
    remote: false,
    startedAt: "2021-09-01",
    endedAt: "2025-06-01",
  },
];
