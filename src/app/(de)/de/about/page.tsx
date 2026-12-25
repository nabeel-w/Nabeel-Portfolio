import { AboutView, aboutMetadata } from "@/views/about";

export const metadata = aboutMetadata("de");

export default function Page() {
  return <AboutView locale="de" />;
}
