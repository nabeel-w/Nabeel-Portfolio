/** Cache tag names. Every admin mutation must expire the tags it touches (see invalidate.ts). */
export const tags = {
  site: "site",
  projects: "projects",
  project: (slug: string) => `project:${slug}`,
  posts: "posts",
  post: (slug: string) => `post:${slug}`,
  milestones: "milestones",
} as const;
