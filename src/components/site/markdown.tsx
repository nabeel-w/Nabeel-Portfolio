import Image from "next/image";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import type { Locale } from "@/i18n/locale";
import { ui } from "@/i18n/ui";
import { parseImageTitle } from "@/lib/image-title";
import { pages } from "@/i18n/pages";
import { rehypeCallouts } from "@/lib/callouts";
import { CodeBlock } from "./code-block";
import { Diagram } from "./diagram";
import { MovingPicture } from "./moving-picture";

function Picture({ src, alt, title, locale }: { src: string; alt: string; title?: string; locale: Locale }) {
  const { width, height, caption } = parseImageTitle(title);
  const animated = src.endsWith("-anim.webp");
  return (
    <figure className="lg:-mr-40">
      {!src.startsWith("/") ? (
        // Pictures from other sites skip the optimiser, which only accepts our own
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" className="h-auto w-full" />
      ) : animated ? (
        <MovingPicture
          src={src}
          still={src.replace("-anim.webp", "-still.webp")}
          alt={alt}
          width={width}
          height={height}
          style={{ maxWidth: width }}
          className="h-auto w-full"
        />
      ) : (
        <a href={src} aria-label={`${ui[locale].picture.open}: ${alt}`}>
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            quality={85}
            sizes="(min-width: 1024px) 832px, 92vw"
            style={{ maxWidth: width }}
            className="h-auto w-full"
          />
        </a>
      )}
      {caption && <figcaption className="mt-3 text-base text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}

const componentsFor = (locale: Locale): Components => ({
  // Pictures become figures, which may not sit inside a paragraph
  p({ node, className, children }) {
    const only = node?.children.length === 1 ? node.children[0] : undefined;
    if (only?.type === "element" && only.tagName === "img") return <>{children}</>;
    return <p className={className}>{children}</p>;
  },
  img({ src, alt, title }) {
    return typeof src === "string" ? <Picture src={src} alt={alt ?? ""} title={title} locale={locale} /> : null;
  },
  pre({ node, children }) {
    const code = node?.children[0];
    const text = code?.type === "element" ? code.children[0] : undefined;
    if (code?.type === "element" && text?.type === "text" && String(code.properties.className).includes("language-mermaid"))
      return <Diagram code={text.value.trimEnd()} id={`diagram-${node?.position?.start.line ?? 0}`} locale={locale} />;
    return <CodeBlock>{children}</CodeBlock>;
  },
  a({ href = "", children }) {
    if (href.startsWith("/")) return <Link href={href}>{children}</Link>;
    return (
      <a href={href} rel="noopener">
        {children}
      </a>
    );
  },
});
const components = { en: componentsFor("en"), de: componentsFor("de") };

/** Raw HTML in the source is never rendered. */
export function Markdown({ children, locale = "en" }: { children: string; locale?: Locale }) {
  return (
    <div className="prose-room">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          rehypeSlug,
          [rehypeCallouts, { titles: pages[locale].blog.callouts }],
          [rehypeHighlight, { plainText: ["mermaid"] }],
        ]}
        components={components[locale]}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
