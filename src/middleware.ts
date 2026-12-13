import { defineMiddleware } from "astro:middleware";

// Pages are rendered on demand from the database and kept for a short while in
// Cloudflare's edge cache (only on the custom domain; a no-op elsewhere). The
// short lifetime replaces purge-on-publish: a new story shows up in 2 minutes.
const HEADER_EXTRAS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (ctx.url.hostname.startsWith("www.")) {
    const to = new URL(ctx.url);
    to.hostname = to.hostname.slice(4);
    return Response.redirect(to.toString(), 301);
  }
  const path = ctx.url.pathname;
  const cacheable = ctx.request.method === "GET" && !path.startsWith("/api/");
  // caches.default only exists on the Workers runtime (not in `astro dev`).
  const cache: Cache | undefined = (globalThis as any).caches?.default;
  if (cacheable && cache) {
    const hit = await cache.match(ctx.request.url);
    if (hit) return new Response(hit.body, hit);
  }

  const res = await next();
  for (const [k, v] of Object.entries(HEADER_EXTRAS)) res.headers.set(k, v);
  if (!cacheable || res.status !== 200) return res;

  if (!res.headers.has("Cache-Control")) {
    const ttl = path.startsWith("/busca") ? 60 : 120;
    res.headers.set("Cache-Control", `public, max-age=0, s-maxage=${ttl}`);
  }
  if (cache) {
    const put = cache.put(ctx.request.url, res.clone());
    (ctx.locals as any).runtime?.ctx?.waitUntil(put);
  }
  return res;
});
