import { BlogView, blogMetadata } from "@/views/blog";

export const metadata = blogMetadata("de");

export default function Page() {
  return <BlogView locale="de" />;
}
