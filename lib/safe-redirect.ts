export const DEFAULT_AUTHED_PATH = "/subjects";

// Accept only same-origin relative paths, so `?next=` can't send users to another site.
export function safeNextPath(next: string | null | undefined): string {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\")
  ) {
    return DEFAULT_AUTHED_PATH;
  }
  return next;
}