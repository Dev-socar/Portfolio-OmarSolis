import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import sitemap from "@astrojs/sitemap";
import { fileURLToPath } from "node:url";

export default defineConfig({
  site: "https://omarsolisdev.com",
  integrations: [tailwind({ applyBaseStyles: false }), sitemap()],
  vite: {
    // Se cargan con import() dinámico: sin esto Vite las descubre tarde y recarga la página en dev.
    optimizeDeps: {
      include: ["three", "gsap", "gsap/ScrollTrigger", "@barba/core", "@emailjs/browser"],
    },
    build: { chunkSizeWarningLimit: 600 },
    resolve: {
      alias: {
        "@src": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  },
});
