import "server-only";
import { updateTag } from "next/cache";
import { tags } from "./tags";

/** Call from server actions after a write, so the editor sees the change on the next request. */
export const invalidate = {
  site: () => updateTag(tags.site),
  project(...slugs: string[]) {
    updateTag(tags.projects);
    for (const slug of slugs) updateTag(tags.project(slug));
    // Posts show the title of the project they are about
    updateTag(tags.posts);
  },
  post(...slugs: string[]) {
    updateTag(tags.posts);
    for (const slug of slugs) updateTag(tags.post(slug));
  },
  milestones: () => updateTag(tags.milestones),
};
