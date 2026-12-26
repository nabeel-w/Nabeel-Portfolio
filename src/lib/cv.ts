/** Where uploaded CVs live. Unlike pictures they are not kept in caches for long, so a removed one is really gone. */
export const CV_PATH = "/media/cv/";

/** What kind of file an uploaded CV is, or null when there is none or it is a link to another site. */
export const cvFormat = (url: string | null) => (url?.startsWith(CV_PATH) ? (url.endsWith(".pdf") ? "PDF" : "Word") : null);
