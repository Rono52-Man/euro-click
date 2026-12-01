import { clearPreviewCookie } from "../../lib/preview-session";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return finish(request);
}

export function POST(request: Request) {
  return finish(request);
}

function finish(request: Request) {
  const url = new URL(request.url);
  const headers = new Headers({
    Location: new URL("/", url).href,
    "Cache-Control": "no-store",
  });
  headers.set("Set-Cookie", clearPreviewCookie(url));
  return new Response(null, { status: 303, headers });
}
