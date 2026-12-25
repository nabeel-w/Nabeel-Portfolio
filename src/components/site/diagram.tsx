import { cacheLife } from "next/cache";
import type { Locale } from "@/i18n/locale";
import { ui } from "@/i18n/ui";
import { type Drawing, draw } from "@/lib/diagram";
import { CodeBlock } from "./code-block";

/** The room there is on a phone, a tablet and a computer, in pixels. */
const [PHONE, TABLET, COMPUTER] = [320, 600, 832];
/** How far a drawing may shrink before its letters get hard to read. */
const SHRINK = 0.78;

async function drawBoth(code: string, id: string) {
  "use cache";
  cacheLife("max");
  try {
    const natural = await draw(code, id);
    const wide = natural.width * SHRINK > COMPUTER ? await draw(code, id, TABLET) : natural;
    // Squeezed onto a phone, the dates of a plan print over each other. Scrolling is better
    const squeeze = wide.width > PHONE && !/^\s*gantt\b/m.test(code);
    return { wide, narrow: squeeze ? await draw(code, `${id}-phone`, PHONE) : null };
  } catch {
    return null;
  }
}

/** Drawn on the server, so readers download no diagram code. A diagram with a mistake is shown as its text. */
export async function Diagram({ code, id, locale }: { code: string; id: string; locale: Locale }) {
  const drawn = await drawBoth(code, id);
  const text = ui[locale].diagram;
  if (!drawn)
    return (
      <CodeBlock>
        <code>{code}</code>
      </CodeBlock>
    );
  return (
    <figure className="diagram lg:-mr-40">
      {drawn.narrow && <Sheet drawing={drawn.narrow} room={PHONE} label={text.label} className="sm:hidden" />}
      <Sheet
        drawing={drawn.wide}
        room={drawn.narrow ? TABLET : PHONE}
        label={text.label}
        className={drawn.narrow ? "max-sm:hidden" : undefined}
      />
      <details className="mt-3 text-base">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-muted-foreground">{text.asText}</summary>
        <pre tabIndex={0}>{code}</pre>
      </details>
    </figure>
  );
}

type SheetProps = { drawing: Drawing; room: number; label: string; className?: string };

/** Shrinks a little to fit. Beyond that it scrolls sideways, because tiny letters help nobody. */
function Sheet({ drawing: { svg, width }, room, label, className }: SheetProps) {
  const named = svg.includes("aria-labelledby=") ? svg : svg.replace('role="img"', `role="img" aria-label="${label}"`);
  return (
    <div
      className={className}
      data-sheet=""
      tabIndex={width * SHRINK > room ? 0 : undefined}
      style={{ "--least": `${Math.round(width * SHRINK)}px` } as React.CSSProperties}
      dangerouslySetInnerHTML={{ __html: named }}
    />
  );
}
