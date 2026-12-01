/** Clean public paths whose initial HTML lives in `public/<path>.html`. */
export const cleanHtmlPaths = [
  "/document-locating",
  "/consulting",
  "/information-center/marriage-registration-portugal",
  "/information-center/apostille-israel-portugal",
  "/information-center/cartao-de-cidadao",
  "/information-center/document-translation-portuguese",
] as const;

const cleanHtmlPathSet = new Set<string>(cleanHtmlPaths);

export type CleanHtmlRoute =
  | { type: "serve"; file: string }
  | { type: "redirect"; pathname: string };

/**
 * Map a clean guide or service path to its HTML file, and send the `.html`
 * or trailing-slash form to the clean path. Other paths are left alone.
 */
export function routeCleanHtml(pathname: string): CleanHtmlRoute | null {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    const bare = pathname.slice(0, -1);
    if (cleanHtmlPathSet.has(bare)) return { type: "redirect", pathname: bare };
  }
  if (pathname.endsWith(".html")) {
    const bare = pathname.slice(0, -5);
    if (cleanHtmlPathSet.has(bare)) return { type: "redirect", pathname: bare };
  }
  if (cleanHtmlPathSet.has(pathname)) return { type: "serve", file: `${pathname}.html` };
  return null;
}
