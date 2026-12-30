import type { Metadata } from "next";
import Link from "next/link";
import { ReadingPage } from "@/components/site/reading-page";
import { shareMetadata } from "@/features/seo/share";
import type { Locale } from "@/i18n/locale";
import { pages } from "@/i18n/pages";

const leads: Record<Locale, string> = {
  en: "What this site keeps about you, which is very little, and for how long.",
  de: "Was diese Seite über dich speichert, nämlich sehr wenig, und wie lange.",
};

export function privacyMetadata(locale: Locale): Metadata {
  const [title, description] = [pages[locale].privacy, leads[locale]];
  return { title, description, ...shareMetadata({ locale, path: "/privacy", title, description }) };
}

/** Both languages must say the same. Change them together. */
export function PrivacyView({ locale }: { locale: Locale }) {
  return (
    <ReadingPage title={pages[locale].privacy} lead={leads[locale]} locale={locale} here="/privacy">
      {locale === "de" ? <German /> : <English />}
    </ReadingPage>
  );
}

function English() {
  return (
    <div className="prose-room">
      <h2>When you visit</h2>
      <p>
        This site sets no cookies for visitors and shows no adverts. Visits are counted twice, to see what people read: by me, and by
        Vercel, which hosts the site. For each page view I keep:
      </p>
      <ul>
        <li>the page and the time</li>
        <li>the name of the website you came from, not the exact page</li>
        <li>your country and whether you use a phone, tablet or computer</li>
        <li>a scrambled code made from your internet address and browser</li>
      </ul>
      <p>
        The code changes every day, so I can&rsquo;t follow anyone from one day to the next. Your address itself is not saved. I also count
        links you follow to other sites, posts read to the end and how often my CV is opened.
      </p>
      <p>I delete single visits after 90 days. After that only daily totals are left.</p>
      <p>
        Vercel&rsquo;s counter, Web Analytics, works without cookies too. It gets the address of the page and of the one you came from, the
        time, your country, region and city, and your type of device, browser and operating system. It recognises a visit by a code made
        from the request, which is thrown away after 24 hours. I see the totals for the last month. Vercel may keep them for longer.
      </p>
      <p>If your browser sends a &ldquo;Do Not Track&rdquo; or Global Privacy Control signal, neither of us counts anything.</p>
      <p>
        Your browser remembers that the opening animation has played until you close the tab, and that you turned the sound on until you
        turn it off. Those notes never leave your device.
      </p>
      <h2>When you write to me</h2>
      <p>
        The contact form saves your name, email address and message so I can answer you. The message is also sent to my own Gmail inbox, and
        you may get a short automatic thank-you from there. So Google handles both emails. Nobody else gets them. I keep a message until I
        delete it, and I will delete yours sooner if you ask. A message that looks like spam is set aside by simple rules on this site and
        deleted after 30 days. To hold back spam, scrambled forms of your internet and email address are also kept for up to two days.
      </p>
      <h2>When something breaks</h2>
      <p>If a page fails, I count which page it was and what went wrong for 90 days. Nothing about you is part of that.</p>
      <h2>Who runs the machines</h2>
      <p>
        The site is hosted by Vercel, which handles every request and keeps short-lived technical logs that can include internet addresses.
        The database is with Neon, in Frankfurt.
      </p>
      <h2>Questions</h2>
      <p>
        Ask through the <Link href="/#contact">contact form</Link>. That includes asking what I hold about you, or asking me to delete it.
      </p>
    </div>
  );
}

function German() {
  return (
    <div className="prose-room">
      <h2>Wenn du die Seite besuchst</h2>
      <p>
        Diese Seite setzt bei Besuchern keine Cookies und zeigt keine Werbung. Besuche werden zweimal gezählt, um zu sehen, was gelesen
        wird: von mir und von Vercel, wo die Seite läuft. Zu jedem Seitenaufruf speichere ich:
      </p>
      <ul>
        <li>die Seite und die Uhrzeit</li>
        <li>den Namen der Website, von der du kommst, aber nicht die genaue Seite</li>
        <li>dein Land und ob du ein Handy, ein Tablet oder einen Computer benutzt</li>
        <li>einen unkenntlich gemachten Code aus deiner Internetadresse und deinem Browser</li>
      </ul>
      <p>
        Der Code ändert sich jeden Tag, ich kann also niemanden von einem Tag zum nächsten verfolgen. Deine Adresse selbst wird nicht
        gespeichert. Außerdem zähle ich, welchen Links zu anderen Websites du folgst, welche Beiträge bis zum Ende gelesen werden und wie
        oft mein Lebenslauf geöffnet wird.
      </p>
      <p>Einzelne Besuche lösche ich nach 90 Tagen. Danach bleiben nur Tagessummen übrig.</p>
      <p>
        Auch der Zähler von Vercel, Web Analytics, kommt ohne Cookies aus. Er bekommt die Adresse der Seite und die der Seite, von der du
        kommst, die Uhrzeit, dein Land, deine Region und Stadt sowie die Art deines Geräts, deinen Browser und dein Betriebssystem. Einen
        Besuch erkennt er an einem Code aus der Anfrage, der nach 24 Stunden verworfen wird. Ich sehe die Summen des letzten Monats. Vercel
        bewahrt sie eventuell länger auf.
      </p>
      <p>Sendet dein Browser ein Signal wie „Do Not Track“ oder Global Privacy Control, zählt keiner von uns beiden etwas.</p>
      <p>
        Dein Browser merkt sich, dass die Animation am Anfang schon lief, bis du den Tab schließt, und dass du den Ton eingeschaltet hast,
        bis du ihn wieder ausschaltest. Diese Notizen verlassen dein Gerät nie.
      </p>
      <h2>Wenn du mir schreibst</h2>
      <p>
        Das Kontaktformular speichert deinen Namen, deine E-Mail-Adresse und deine Nachricht, damit ich dir antworten kann. Die Nachricht
        geht außerdem an mein eigenes Gmail-Postfach, und von dort bekommst du eventuell ein kurzes automatisches Dankeschön. Beide E-Mails
        laufen also über Google. Sonst bekommt sie niemand. Ich behalte eine Nachricht, bis ich sie lösche, und auf deinen Wunsch lösche ich
        sie früher. Was nach Spam aussieht, sortieren einfache Regeln auf dieser Seite aus, und nach 30 Tagen wird es gelöscht. Zum Schutz
        vor Spam werden außerdem bis zu zwei Tage lang unkenntlich gemachte Formen deiner Internet- und E-Mail-Adresse aufbewahrt.
      </p>
      <h2>Wenn etwas kaputtgeht</h2>
      <p>Wenn eine Seite nicht funktioniert, zähle ich 90 Tage lang, welche es war und was schiefging. Über dich steht dort nichts.</p>
      <h2>Wer die Technik betreibt</h2>
      <p>
        Die Seite läuft bei Vercel. Vercel verarbeitet jede Anfrage und führt kurzlebige technische Protokolle, die Internetadressen
        enthalten können. Die Datenbank liegt bei Neon in Frankfurt.
      </p>
      <h2>Fragen</h2>
      <p>
        Schreib mir über das <Link href="/de#contact">Kontaktformular</Link>, auch wenn du wissen möchtest, was ich über dich gespeichert
        habe, oder wenn ich es löschen soll.
      </p>
    </div>
  );
}
