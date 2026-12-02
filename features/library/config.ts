/**
 * Type-based library views. Each nav item maps to a set of `metadata.kind`
 * values produced by the capture/upload flows.
 */
import type { LibraryItem, Snippet } from "@/features/snippets/types";

export type LibraryType = "images" | "links" | "docs" | "files";

export const LIBRARY_KINDS: Record<LibraryType, readonly string[]> = {
  images: ["image"],
  links: ["url"],
  docs: ["pdf", "office"],
  files: ["file", "archive", "audio", "video"],
};

export const LIBRARY_META: Record<LibraryType, { title: string; description: string }> = {
  images: { title: "Images", description: "Every image you've synced, newest first." },
  links: { title: "Links", description: "URLs saved from any of your devices." },
  docs: { title: "Documents", description: "PDFs and office documents." },
  files: { title: "Files", description: "Archives, audio, video, and other files." },
};

export function isLibraryType(value: string): value is LibraryType {
  return value === "images" || value === "links" || value === "docs" || value === "files";
}

/** Per-page "Add" action config. `accept` drives the file picker; links use text. */
export const LIBRARY_ADD: Record<
  LibraryType,
  { label: string; accept?: string; isLink?: boolean }
> = {
  images: { label: "Add image", accept: "image/*" },
  links: { label: "Add link", isLink: true },
  docs: {
    label: "Add document",
    accept: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,application/pdf",
  },
  files: { label: "Add file", accept: "*/*" },
};

/** Which library view a synced item belongs to, from its metadata.kind. */
export function libraryTypeForKind(kind: string): LibraryType {
  if (kind === "image") return "images";
  if (kind === "url") return "links";
  if (kind === "pdf" || kind === "office") return "docs";
  return "files";
}

/** True for kinds that live in the Library (not code or text). */
export function isLibraryKind(kind: unknown): kind is string {
  return typeof kind === "string" && Object.values(LIBRARY_KINDS).some((kinds) => kinds.includes(kind));
}

/**
 * A saved item as a Library item, or null when it is code or text. Lets a
 * mixed list (Home) show links and files the way their own pages do.
 */
export function libraryItemFromSnippet(snippet: Snippet): LibraryItem | null {
  const { kind, mimeType, path, source } = snippet.metadata;
  if (!isLibraryKind(kind)) return null;
  return {
    id: snippet.id,
    name: snippet.title && snippet.title.length > 0 ? snippet.title : snippet.content,
    kind,
    mimeType: typeof mimeType === "string" ? mimeType : null,
    path: typeof path === "string" ? path : null,
    source: typeof source === "string" ? source : null,
    createdAt: snippet.createdAt,
    favorite: snippet.favorite,
    kept: snippet.pinned || snippet.favorite,
  };
}

/** Coarse content kind from a MIME type (mirrors the capture flow). */
export function kindFromMime(mime: string): string {
  const m = mime.toLowerCase();
  if (m.startsWith("image/")) return "image";
  if (m.startsWith("audio/")) return "audio";
  if (m.startsWith("video/")) return "video";
  if (m === "application/pdf") return "pdf";
  if (m.includes("zip")) return "archive";
  if (
    m.includes("word") ||
    m.includes("excel") ||
    m.includes("spreadsheet") ||
    m.includes("presentation") ||
    m.includes("officedocument")
  ) {
    return "office";
  }
  return "file";
}

/** Friendly label for the originating platform (metadata.source). */
export function sourceLabel(source: string | null): string | null {
  if (source === "web") return "Web";
  if (source === "mobile") return "Android";
  if (source === "extension") return "Extension";
  return null;
}
