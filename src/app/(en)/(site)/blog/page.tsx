import { BlogView, blogMetadata } from "@/views/blog";

export const metadata = blogMetadata("en");

export default function Page() {
  return <BlogView locale="en" />;
}
