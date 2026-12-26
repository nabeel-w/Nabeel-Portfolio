import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const { requireAdmin, shown } = vi.hoisted(() => ({ requireAdmin: vi.fn(), shown: vi.fn(() => null) }));
vi.mock("@/lib/session", () => ({ requireAdmin }));
vi.mock("@/features/admin/actions", () => ({ deleteProject: vi.fn() }));
vi.mock("@/features/admin/library", () => ({ getLibrary: async () => [] }));
vi.mock("./project-form", () => ({ ProjectForm: shown }));

import EditProjectPage from "./page";

const createdAt = new Date("2026-12-20T10:00:00Z");
const texts = { title: "Now", tagline: null, summary: null, role: null, body: "New text", german: null };
const project = {
  ...{ id: "w1", slug: "work", status: "PUBLISHED", updatedAt: createdAt, coverId: null, order: 0, stage: "LIVE" },
  ...{ startedAt: null, endedAt: null, repoUrl: null, liveUrl: null, technologies: [], ...texts },
  revisions: [{ id: "v1", createdAt, snapshot: { ...texts, title: "Before", body: "Old text" } }],
};

it("fills the form with an older version and changes nothing by itself", async () => {
  const db = { project: { findUnique: async () => project, aggregate: async () => ({ _max: { order: 0 } }) } };
  requireAdmin.mockResolvedValue({ db });
  const open = async (query: object) =>
    render(await EditProjectPage({ params: Promise.resolve({ id: "w1" }), searchParams: Promise.resolve(query) } as never));
  const { unmount } = await open({});
  expect(shown).toHaveBeenLastCalledWith(expect.objectContaining({ project: expect.objectContaining({ body: "New text" }) }), undefined);
  expect(screen.getByRole("link", { name: "Open in the form" })).toHaveAttribute("href", expect.stringContaining("?version=v1"));
  unmount();
  await open({ version: "v1" });
  const old = { title: "Before", body: "Old text", version: createdAt.toISOString(), slug: "work" };
  expect(shown).toHaveBeenLastCalledWith(expect.objectContaining({ project: expect.objectContaining(old) }), undefined);
  expect(screen.getByText(/Save to bring them back/)).toBeVisible();
});
