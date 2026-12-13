// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  site: "https://centraldenoticias24h.com",
  output: "server",
  adapter: cloudflare({ imageService: "passthrough" }),
  trailingSlash: "ignore",
  build: { inlineStylesheets: "always" },
  compressHTML: true,
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
});
