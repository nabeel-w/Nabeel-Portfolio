import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/page-title";
import { findUses, getLibrary } from "@/features/admin/library";
import { requireAdmin } from "@/lib/session";
import { Library } from "./library";

export const metadata: Metadata = { title: "Images" };

export default async function MediaPage() {
  const { db } = await requireAdmin();
  const [images, usesOf] = await Promise.all([getLibrary(db), findUses(db)]);
  return (
    <>
      <PageTitle title="Images">Pictures and small GIFs, up to 4 MB. Location and camera details are removed from every photo.</PageTitle>
      <Library images={images.map((image) => ({ ...image, uses: usesOf(image) }))} />
    </>
  );
}
