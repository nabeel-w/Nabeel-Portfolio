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
];

export const site = {
  name: "Nabeel Wasif",
  role: "Software Engineer",
  location: "Kolkata, India",
  bio: "Nabeel Wasif is a full-stack software engineer from Kolkata, India. He works at Citizen Techies, building a project management platform for home builders with AI agents alongside the team, and maintains Anonify, an open-source document redaction tool. He is moving to Ilmenau, Germany, for the Research in Computer and Systems Engineering master's at TU Ilmenau.",
  availability: null as string | null,
  cvUrl: null as string | null,
  socials: [
    { label: "GitHub", url: "https://github.com/nabeel-w" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/nabeelwasif" },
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
export const images = [workflow, journey];

export const projects = [
  {
    slug: "anonify",
    title: "Anonify 2.0",
    cover: workflow as SeedImage | null,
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
    slug: "code-space",
    title: "CodeSpace",
    cover: null,
    tagline: "Write and run code in the browser",
    summary: "An online coding sandbox that runs code people submit, inside a container with every language runtime it needs.",
    role: "Creator",
    startedAt: null,
    endedAt: null,
    stage: "SHIPPED" as const,
    repoUrl: "https://github.com/nabeel-w/Code-Space",
    liveUrl: null,
    technologies: ["nodejs", "react", "docker", "google-cloud"],
    body: `## The problem

Running code that someone types into a web page needs several language runtimes on the server. That made the first version hard to host anywhere.

## What changed

I packaged the application and its runtimes into one Docker image and deployed it to Google Cloud. The same container runs on my laptop and in the cloud, so there is nothing to install by hand.

## What I learned

Building it taught me how a server starts and controls other processes, and how much setup a container can take away.`,
  },
  {
    slug: "anonify-original",
    title: "Anonify, the original",
    cover: null,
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
