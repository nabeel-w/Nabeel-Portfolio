import type { Metadata } from "next";
import Link from "next/link";
import { ReadingPage } from "@/components/site/reading-page";
import { shareMetadata } from "@/features/seo/share";

const description = "What this site keeps about you, which is very little, and for how long.";

export const metadata: Metadata = { title: "Privacy", description, ...shareMetadata("/privacy", "Privacy", description) };

export default function PrivacyPage() {
  return (
    <ReadingPage title="Privacy" lead={description}>
      <div className="prose-room">
        <h2>When you visit</h2>
        <p>
          This site sets no cookies for visitors, shows no adverts and uses no tracking service. I count visits myself, to see what people
          read. For each page view I keep:
        </p>
        <ul>
          <li>the page and the time</li>
          <li>the name of the website you came from, not the exact page</li>
          <li>your country and whether you use a phone, tablet or computer</li>
          <li>a scrambled code made from your internet address and browser</li>
        </ul>
        <p>
          The code changes every day, so I can&rsquo;t follow anyone from one day to the next. Your address itself is not saved. I also
          count links you follow to other sites and posts read to the end.
        </p>
        <p>
          Single visits are deleted after 90 days. After that only daily totals are left. If your browser sends a &ldquo;Do Not Track&rdquo;
          or Global Privacy Control signal, nothing is counted.
        </p>
        <p>
          Your browser remembers that the loading screen has played until you close the tab, and that you turned the sound on until you turn
          it off. Those notes never leave your device.
        </p>
        <h2>When you write to me</h2>
        <p>
          The contact form saves your name, email address and message so I can answer you. Nobody else gets them. I keep a message until I
          delete it, and I will delete yours sooner if you ask. To hold back spam, a scrambled form of your internet address is also kept
          for up to two days.
        </p>
        <h2>Who runs the machines</h2>
        <p>
          The site is hosted by Vercel, which handles every request and keeps short-lived technical logs that can include internet
          addresses. The database is with Neon, in Frankfurt.
        </p>
        <h2>Questions</h2>
        <p>
          Ask through the <Link href="/#contact">contact form</Link>. That includes asking what I hold about you, or asking me to delete it.
        </p>
      </div>
    </ReadingPage>
  );
}
