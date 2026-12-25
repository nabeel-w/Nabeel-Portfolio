import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/site/header";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap grid items-center gap-10 py-12 md:grid-cols-2">
        <div>
          <h1 className="text-title">This page was redacted</h1>
          <p className="mt-5 text-lg text-muted-foreground">Or it never existed. Either way, there is nothing left to find here.</p>
          <p className="mt-8">
            <Link className="text-link" href="/">
              Back to the start
            </Link>
          </p>
        </div>
        <Image
          src="/art/guitar.webp"
          alt=""
          width={972}
          height={1000}
          sizes="(min-width: 768px) 28rem, 85vw"
          className="mx-auto h-auto w-full max-w-md"
        />
      </main>
    </>
  );
}
