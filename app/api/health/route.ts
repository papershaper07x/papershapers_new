export function GET() {
  return Response.json({ status: "ok", service: "papershapers-web" }, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
