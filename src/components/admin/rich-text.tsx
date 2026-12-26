"use client";

import { type Editor, EditorContent, useEditor, useEditorState } from "@tiptap/react";
import * as Icon from "lucide-react";
import { type ComponentType, type ReactNode, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { LibraryImage } from "@/features/admin/actions";
import { formatImageTitle, parseImageTitle } from "@/lib/image-title";
import { readingMinutes } from "@/lib/reading";
import { cn } from "@/lib/utils";
import { DiagramPanel, starter } from "./diagram-panel";
import { editorExtensions } from "./editor-extensions";
import { useAdminForm } from "./form";
import { ImageGrid, UploadButton } from "./image-picker";
import { sendImage } from "./upload";

type Tool = { label: string; icon: ComponentType<{ className?: string }>; run: () => void; active?: boolean; disabled?: boolean };

function ToolButton({ label, icon: Glyph, run, active, disabled }: Tool) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()} // keep the text selected
      onClick={run}
      className={cn(
        "grid size-10 place-items-center rounded-md hover:bg-accent disabled:opacity-35",
        active && "bg-primary text-primary-foreground hover:bg-primary",
      )}
    >
      <Glyph className="size-5" />
    </button>
  );
}

const Group = ({ children }: { children: ReactNode }) => <div className="flex border-r pr-1 last:border-0">{children}</div>;

function Toolbar({ editor, panel, setPanel }: { editor: Editor; panel: Panel; setPanel: (panel: Panel) => void }) {
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullets: e.isActive("bulletList"),
      numbers: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      block: e.isActive("codeBlock"),
      diagram: e.isActive("codeBlock", { language: "mermaid" }),
      link: e.isActive("link"),
      table: e.isActive("table"),
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();
  const toggle = (next: Panel) => setPanel(panel === next ? null : next);
  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-1">
      <Group>
        <ToolButton label="Undo" icon={Icon.Undo2} run={() => chain().undo().run()} disabled={!on.undo} />
        <ToolButton label="Redo" icon={Icon.Redo2} run={() => chain().redo().run()} disabled={!on.redo} />
      </Group>
      <Group>
        <ToolButton label="Heading" icon={Icon.Heading2} active={on.h2} run={() => chain().toggleHeading({ level: 2 }).run()} />
        <ToolButton label="Smaller heading" icon={Icon.Heading3} active={on.h3} run={() => chain().toggleHeading({ level: 3 }).run()} />
      </Group>
      <Group>
        <ToolButton label="Bold" icon={Icon.Bold} active={on.bold} run={() => chain().toggleBold().run()} />
        <ToolButton label="Italic" icon={Icon.Italic} active={on.italic} run={() => chain().toggleItalic().run()} />
        <ToolButton label="Strikethrough" icon={Icon.Strikethrough} active={on.strike} run={() => chain().toggleStrike().run()} />
        <ToolButton label="Code" icon={Icon.Code} active={on.code} run={() => chain().toggleCode().run()} />
        <ToolButton label="Link" icon={Icon.Link} active={on.link || panel === "link"} run={() => toggle("link")} />
      </Group>
      <Group>
        <ToolButton label="Bullet list" icon={Icon.List} active={on.bullets} run={() => chain().toggleBulletList().run()} />
        <ToolButton label="Numbered list" icon={Icon.ListOrdered} active={on.numbers} run={() => chain().toggleOrderedList().run()} />
        <ToolButton label="Quote" icon={Icon.TextQuote} active={on.quote} run={() => chain().toggleBlockquote().run()} />
        <ToolButton
          label="Note box"
          icon={Icon.MessageSquareWarning}
          disabled={on.quote}
          run={() =>
            chain()
              .insertContent({
                type: "blockquote",
                content: [{ type: "paragraph", content: [{ type: "text", text: "[!NOTE] Write here. TIP and WARNING work too." }] }],
              })
              .run()
          }
        />
        <ToolButton label="Code block" icon={Icon.SquareCode} active={on.block} run={() => chain().toggleCodeBlock().run()} />
      </Group>
      <Group>
        <ToolButton label="Image" icon={Icon.Image} active={panel === "image"} run={() => toggle("image")} />
        <ToolButton
          label="Table"
          icon={Icon.Table}
          active={on.table}
          disabled={on.table}
          run={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        />
        <ToolButton
          label="Diagram"
          icon={Icon.Workflow}
          active={on.diagram}
          disabled={on.block}
          run={() =>
            chain()
              .insertContent({ type: "codeBlock", attrs: { language: "mermaid" }, content: [{ type: "text", text: starter }] })
              .run()
          }
        />
        <ToolButton label="Divider" icon={Icon.Minus} run={() => chain().setHorizontalRule().run()} />
      </Group>
      {on.table && (
        <Group>
          <ToolButton label="Add a row below" icon={Icon.BetweenVerticalStart} run={() => chain().addRowAfter().run()} />
          <ToolButton label="Add a column to the right" icon={Icon.BetweenHorizontalStart} run={() => chain().addColumnAfter().run()} />
          <ToolButton label="Delete this row" icon={Icon.FoldVertical} run={() => chain().deleteRow().run()} />
          <ToolButton label="Delete this column" icon={Icon.FoldHorizontal} run={() => chain().deleteColumn().run()} />
          <ToolButton label="Delete the table" icon={Icon.Trash2} run={() => chain().deleteTable().run()} />
        </Group>
      )}
    </div>
  );
}

type Panel = "link" | "image" | null;

/** Web addresses, email links and pages on this site. Adds https:// when it was left off. */
export function cleanLink(value: string): string | null {
  const text = value.trim();
  if (/^(https?:\/\/|mailto:)\S+$/i.test(text) || /^\/(?!\/)\S*$/.test(text) || /^#\S+$/.test(text)) return text;
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) ? `https://${text}` : null;
}

function LinkPanel({ editor, close }: { editor: Editor; close: () => void }) {
  const [value, setValue] = useState<string>(editor.getAttributes("link").href ?? "");
  const [error, setError] = useState("");
  const id = useId();
  function apply() {
    const href = cleanLink(value);
    if (!href) return setError("Use an address like example.com or /work/anonify");
    const chain = editor.chain().focus().extendMarkRange("link");
    if (editor.state.selection.empty && !editor.isActive("link"))
      chain.insertContent({ type: "text", text: value.trim(), marks: [{ type: "link", attrs: { href } }] }).run();
    else chain.setLink({ href }).run();
    close();
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label htmlFor={id}>Link to</label>
      <Input
        id={id}
        autoFocus
        value={value}
        placeholder="https://"
        aria-invalid={error ? true : undefined}
        className="h-11 w-full max-w-md text-base md:text-base"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
          if (event.key !== "Enter") return;
          event.preventDefault(); // Enter here must not send the whole form
          apply();
        }}
      />
      <Button className="h-11 px-4 text-base" onClick={apply}>
        Add link
      </Button>
      {editor.isActive("link") && (
        <Button
          variant="ghost"
          className="h-11 px-4 text-base"
          onClick={() => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            close();
          }}
        >
          Remove link
        </Button>
      )}
      <span role="status" className="text-destructive">
        {error}
      </span>
    </div>
  );
}

/** Description and caption for the selected picture. */
function ImagePanel({ editor }: { editor: Editor }) {
  const image = useEditorState({ editor, selector: ({ editor: e }) => (e.isActive("image") ? e.getAttributes("image") : null) });
  // The key starts the fields afresh when another picture is selected
  return image && <ImageFields key={image.src} editor={editor} alt={image.alt ?? ""} title={image.title} />;
}

export function ImageFields({ editor, alt, title }: { editor: Editor; alt: string; title: string | null }) {
  // Typed text is kept here: the stored caption is tidied, which would eat the space after each word
  const [caption, setCaption] = useState(parseImageTitle(title).caption);
  const { width, height } = parseImageTitle(title);
  // Not .focus(): that would pull the cursor out of these fields while typing
  const update = (attrs: Record<string, string>) => editor.commands.updateAttributes("image", attrs);
  const stay = (event: React.KeyboardEvent) => event.key === "Enter" && event.preventDefault();
  return (
    <div className="grid gap-4 border-t px-3 py-4 sm:grid-cols-2">
      <label className="grid content-start gap-2">
        Description, if you can&rsquo;t see it
        <Input
          className="h-11 text-base md:text-base"
          defaultValue={alt}
          onKeyDown={stay}
          onChange={(event) => update({ alt: event.target.value.replace(/[[\]]/g, "") })}
        />
      </label>
      <label className="grid content-start gap-2">
        Caption (optional)
        <Input
          className="h-11 text-base md:text-base"
          value={caption}
          onKeyDown={stay}
          onChange={(event) => {
            setCaption(event.target.value);
            update({ title: formatImageTitle(width, height, event.target.value) });
          }}
        />
      </label>
    </div>
  );
}

const imageNode = (image: LibraryImage) => ({
  type: "image",
  attrs: { src: image.url, alt: image.alt, title: formatImageTitle(image.width, image.height) },
});

export function RichText({
  name,
  label,
  defaultValue,
  library,
}: {
  name: string;
  label: string;
  defaultValue: string;
  library: LibraryImage[];
}) {
  const [markdown, setMarkdown] = useState(defaultValue);
  const [source, setSource] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [status, setStatus] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const error = useAdminForm().state?.errors?.[name];
  const id = useId();

  const change = (next: string) => {
    setMarkdown(next);
    field.current?.dispatchEvent(new Event("input", { bubbles: true }));
  };

  async function addFiles(files: File[], at?: number) {
    for (const file of files) {
      setStatus(`Uploading ${file.name}…`);
      const result = await sendImage(file);
      if ("error" in result) return setStatus(result.error);
      if (at === undefined) editor?.chain().focus().insertContent(imageNode(result.image)).run();
      else editor?.chain().focus().insertContentAt(Math.min(at, editor.state.doc.content.size), imageNode(result.image)).run();
    }
    setStatus("Uploaded. Select the picture to describe it.");
  }

  const images = (list?: FileList | null) => [...(list ?? [])].filter((file) => file.type.startsWith("image/"));

  const editor = useEditor({
    extensions: editorExtensions,
    content: defaultValue,
    contentType: "markdown",
    immediatelyRender: false,
    onUpdate: ({ editor: e }) => change(e.getMarkdown()),
    editorProps: {
      attributes: {
        class: "prose-room min-h-96 px-5 py-6 outline-none sm:px-8",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
      },
      handlePaste: (_view, event) => {
        const files = images(event.clipboardData?.files);
        // Copies from Word and Google Docs carry a picture of the text as well. The text is what was meant.
        if (!files.length || event.clipboardData?.getData("text/plain")) return false;
        void addFiles(files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = images(event.dataTransfer?.files);
        if (moved || !files.length) return false;
        event.preventDefault();
        void addFiles(files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos);
        return true;
      },
    },
  });

  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-4">
        <span className="font-medium">{label}</span>
        <Button
          variant="ghost"
          className="h-11 px-3 text-base"
          aria-pressed={source}
          onClick={() => {
            if (source) editor?.commands.setContent(markdown, { contentType: "markdown", emitUpdate: false });
            setSource(!source);
            setPanel(null);
          }}
        >
          {source ? "Back to the editor" : "Edit as Markdown"}
        </Button>
      </div>
      <input ref={field} type="hidden" name={name} value={markdown} />
      <div className={cn("rounded-md border bg-background focus-within:border-foreground", error && "border-destructive")}>
        {source ? (
          <Textarea
            id={id}
            aria-label={`${label}, as Markdown`}
            value={markdown}
            onChange={(event) => change(event.target.value)}
            className="min-h-[32rem] resize-y rounded-md border-0 p-5 text-base shadow-none md:text-base"
          />
        ) : (
          <>
            <div className="sticky top-0 z-10 rounded-t-md border-b bg-background p-1.5">
              {editor && <Toolbar editor={editor} panel={panel} setPanel={setPanel} />}
              {editor && panel === "link" && (
                <div className="border-t px-2 pt-3 pb-2">
                  <LinkPanel editor={editor} close={() => setPanel(null)} />
                </div>
              )}
              {editor && panel === "image" && (
                <div className="grid gap-4 border-t px-2 pt-3 pb-2">
                  <UploadButton
                    onDone={(image) => {
                      editor.chain().focus().insertContent(imageNode(image)).run();
                      setPanel(null);
                    }}
                  />
                  <ImageGrid
                    images={library}
                    onPick={(image) => {
                      editor.chain().focus().insertContent(imageNode(image)).run();
                      setPanel(null);
                    }}
                  />
                </div>
              )}
              {editor && <ImagePanel editor={editor} />}
              {editor && <DiagramPanel editor={editor} />}
            </div>
            <EditorContent editor={editor} className="min-h-96" />
          </>
        )}
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-6 text-[0.9375rem] text-muted-foreground">
        <p role="status">{error ? <span className="text-destructive">{error}</span> : status}</p>
        <p>{readingMinutes(markdown)} min read</p>
      </div>
    </div>
  );
}
