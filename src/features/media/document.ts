import "server-only";
import { MAX_UPLOAD_BYTES, UploadError } from "./process";

/** Finds out what a document really is from its content, because names and types sent by a browser prove nothing. */
export function documentType(data: Buffer): "pdf" | "docx" {
  if (data.byteLength > MAX_UPLOAD_BYTES) throw new UploadError("That file is over 4 MB. Export a smaller one.");
  if (data.subarray(0, 1024).includes("%PDF-")) return "pdf";
  // A .docx is a zip, and zips keep the names of their files readable
  if (data.subarray(0, 4).equals(Buffer.from("PK\x03\x04")) && data.includes("word/document.xml")) {
    if (data.includes("vbaProject.bin")) throw new UploadError("That Word file contains macros. Save it as a plain .docx first.");
    return "docx";
  }
  throw new UploadError("Use a PDF or a Word file (.docx).");
}
