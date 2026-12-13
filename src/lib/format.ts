import { CATEGORIES, CITIES, SITE, SUPABASE, type CityKey } from "./config";

const TZ = "America/Sao_Paulo";

function parts(iso: string) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  const [y, m, d] = f.format(new Date(iso)).split("-");
  return { y, m, d };
}

/** Article URL, same pattern as the old WordPress site: /AAAA/MM/DD/slug/ */
export function postPath(p: { slug: string; published_at: string }): string {
  const { y, m, d } = parts(p.published_at);
  return `/${y}/${m}/${d}/${p.slug}/`;
}
export const absolute = (path: string) => new URL(path, SITE.url).toString();

export function cityOf(key: string) {
  return CITIES[(key as CityKey) in CITIES ? (key as CityKey) : "regiao"];
}
export const categoryName = (key: string) => CATEGORIES[key] ?? "Notícias";

export function storageUrl(path: string): string {
  return `${SUPABASE.url}/storage/v1/object/public/media/${path.split("/").map(encodeURIComponent).join("/")}`;
}

// Cloudflare Image Transformations (free: 5,000 unique per month) only work on the
// custom domain with the feature switched on. Build with PUBLIC_CF_IMAGES=1 then;
// without it the original file is served.
const CF_IMAGES = import.meta.env.PUBLIC_CF_IMAGES === "1";
// onerror=redirect: past the free quota the reader still gets the original photo.
const resize = (src: string, opts: string) => `/cdn-cgi/image/${opts},onerror=redirect/${src}`;

export function img(path: string | null | undefined, w: number, h?: number, q = 70): string {
  if (!path) return "/og-default.png";
  if (path.startsWith("mock/")) return `/${path}`;
  const src = storageUrl(path);
  if (!CF_IMAGES) return src;
  return resize(src, `width=${w},quality=${q},format=auto${h ? `,height=${h},fit=cover` : ""}`);
}

/** Crop anchor that keeps the headline balloon of the cover inside the card. */
// `boxRatio` is the card's width/height (16/9, 4/3, 1...). The crop window is moved so the
// balloon's center lands in the middle of the card, without running past the image edges.
export function focusStyle(
  p: { cover_focus?: number | null; cover_width?: number | null; cover_height?: number | null },
  boxRatio = 16 / 9,
): string {
  const w = p.cover_width ?? 0;
  const h = p.cover_height ?? 0;
  if (!w || !h) return "";
  const visible = w / boxRatio / h; // share of the image height that fits in the card
  if (visible >= 1) return "";
  const focus = p.cover_focus ?? (h > w * 1.05 ? 0.4 : 0.5);
  const top = Math.min(Math.max(focus - visible / 2, 0), 1 - visible);
  return `object-position:50% ${((top / (1 - visible)) * 100).toFixed(1)}%`;
}

export function srcset(path: string | null | undefined, widths: number[], ratio?: number): string {
  if (!path) return "";
  return widths.map((w) => `${img(path, w, ratio ? Math.round(w / ratio) : undefined)} ${w}w`).join(", ");
}

/** Absolute JPEG URL for social previews (WhatsApp/Facebook don't like WebP). */
export function ogImage(path: string | null | undefined): string {
  if (!path) return absolute("/og-default.png");
  if (!CF_IMAGES) return storageUrl(path);
  return absolute(resize(storageUrl(path), "width=1200,height=630,fit=cover,gravity=top,format=jpeg,quality=80"));
}

export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (diff < 60) return "agora";
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`;
  if (diff < 86400) {
    const h = Math.floor(diff / 3600);
    return `há ${h} hora${h > 1 ? "s" : ""}`;
  }
  if (diff < 7 * 86400) {
    const d = Math.floor(diff / 86400);
    return `há ${d} dia${d > 1 ? "s" : ""}`;
  }
  return shortDate(iso);
}

export function shortDate(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}

export function fullDateTime(iso: string): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(d);
  return `${date} às ${time.replace(":", "h")}`;
}

export function todayLong(): string {
  const s = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function readingMinutes(html: string): number {
  return Math.max(1, Math.round(stripTags(html).split(" ").length / 200));
}

export function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

/** Insert a node after the Nth paragraph of article HTML (for the in-article ad and CTA). */
export function splitAfterParagraph(html: string, n: number): [string, string] {
  let idx = -1;
  let from = 0;
  for (let i = 0; i < n; i++) {
    idx = html.indexOf("</p>", from);
    if (idx === -1) return [html, ""];
    from = idx + 4;
  }
  return [html.slice(0, from), html.slice(from)];
}
