import Image from "next/image";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/** `![alt](src "1200x534 Caption")`: the size keeps the layout still while the picture loads. */
export function parseImageTitle(title: string | undefined) {
  const match = /^(\d+)x(\d+)(?:\s+(.*))?$/.exec(title ?? "");
  return { width: Number(match?.[1] ?? 1200), height: Number(match?.[2] ?? 675), caption: match?.[3] ?? (match ? "" : (title ?? "")) };
}

function Picture({ src, alt, title }: { src: string; alt: string; title?: string }) {
  const { width, height, caption } = parseImageTitle(title);
  const animated = src.endsWith("-anim.webp");
  return (
    <figure className="lg:-mr-40">
      {animated ? (
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcSet={src.replace("-anim.webp", "-still.webp")} />
          {/* next/image would drop the animation */}
          {}
          <img src={src} alt={alt} width={width} height={height} loading="lazy" className="h-auto w-full" />
        </picture>
      ) : (
        <a href={src} aria-label={`Open full size: ${alt}`}>
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            quality={85}
            sizes="(min-width: 1024px) 832px, 92vw"
            className="h-auto w-full"
          />
        </a>
      )}
      {caption && <figcaption className="mt-3 text-base text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}

const components: Components = {
  // Pictures become figures, which may not sit inside a paragraph
  p({ node, children }) {
    const only = node?.children.length === 1 ? node.children[0] : undefined;
    if (only?.type === "element" && only.tagName === "img") return <>{children}</>;
    return <p>{children}</p>;
  },
  img({ src, alt, title }) {
    return typeof src === "string" ? <Picture src={src} alt={alt ?? ""} title={title} /> : null;
  },
  a({ href = "", children }) {
    if (href.startsWith("/")) return <Link href={href}>{children}</Link>;
    return (
      <a href={href} rel="noopener">
        {children}
      </a>
    );
  },
};

/** Raw HTML in the source is never rendered. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-room">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
