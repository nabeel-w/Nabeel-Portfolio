import { notFound } from "next/navigation";

/** Unknown addresses under /de get the German "not found" page instead of the English one. */
export default function Page() {
  notFound();
}
