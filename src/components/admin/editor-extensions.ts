import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { parseImageTitle } from "@/lib/image-title";

/** Looks like the figure on the site. Pictures pasted from other websites are left out: only uploaded ones are ours to use. */
const Figure = Image.extend({
  parseHTML() {
    const own = (element: HTMLElement) => {
      const img = element.matches("img") ? element : element.querySelector("img");
      const src = img?.getAttribute("src");
      return src?.startsWith("/media/") ? { src, alt: img!.getAttribute("alt"), title: img!.getAttribute("title") } : false;
    };
    return [
      { tag: "figure", getAttrs: own },
      { tag: "img", getAttrs: own },
    ];
  },
  renderHTML({ node }) {
    const { src, alt, title } = node.attrs;
    const { caption } = parseImageTitle(title);
    const img: [string, Record<string, unknown>] = ["img", { src, alt, title }];
    return caption ? ["figure", {}, img, ["figcaption", {}, caption]] : ["figure", {}, img];
  },
});

/** Only things Markdown can store, so nothing is lost between the editor and the site. */
export const editorExtensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    underline: false,
    link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
  }),
  Figure,
  TableKit.configure({ table: { resizable: false } }),
  Placeholder.configure({ placeholder: "Start writing. Type ## for a heading, or drop in a picture." }),
  Markdown,
];
