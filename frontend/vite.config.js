import { readFileSync } from "node:fs";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const { SITE_ORIGIN } = loadEnv(mode, process.cwd(), "SITE_");
  const origin = SITE_ORIGIN ? new URL(SITE_ORIGIN).origin : "";
  return {
    plugins: [
      react(), tailwindcss(),
      {
        name: "attyre-public-metadata",
        apply: "build",
        transformIndexHtml(html) {
          return origin ? html.replace('content="/editorial.jpg"', `content="${origin}/editorial.jpg"`) : html;
        },
        generateBundle() {
          if (!origin) return;
          const robots = readFileSync(new URL("./public/robots.txt", import.meta.url), "utf8");
          this.emitFile({type:"asset",fileName:"robots.txt",source:robots.trimEnd() + "\nSitemap: " + origin + "/sitemap.xml\n"});
          const pages = ["/", "/products"].map(path => `<url><loc>${origin}${path}</loc></url>`).join("");
          this.emitFile({type:"asset",fileName:"sitemap.xml",source:`<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages}</urlset>`});
        },
      },
    ],
    server: {proxy:{"/api":{target:process.env.API_PROXY_TARGET || "http://localhost:3000",changeOrigin:true}}},
  };
});
