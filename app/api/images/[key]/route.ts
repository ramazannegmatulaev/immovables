import { env } from "cloudflare:workers";
import { catalog } from "@/db/catalog";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const path = new URL(request.url).pathname;
  const key = path.split("/").pop()!;
  const invalid = () => new Response(null, { status: 404 });
  if (
    !/^[a-f0-9-]{36}\.jpg$/.test(key) ||
    !(await catalog()).listings.some((x) => x.photos.includes(path))
  )
    return invalid();
  const file = await env.BUCKET!.get(key);
  if (!file) return invalid();
  return new Response(file.body, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
