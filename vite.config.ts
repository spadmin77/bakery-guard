import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import business from "./business.json";
const name = business.name.trim();
if (
  !name ||
  !Number.isInteger(business.cutoffHour) ||
  business.cutoffHour < 0 ||
  business.cutoffHour > 23 ||
  !/^[A-Z]{3}$/.test(business.currency)
)
  throw Error("Check business.json");
new Intl.DateTimeFormat("en", { timeZone: business.timeZone });
export default defineConfig(({ mode }) => ({
  build: {
    rollupOptions: {
      output: { manualChunks: { supabase: ["@supabase/supabase-js"] } },
    },
  },
  define: {
    ...(mode === "fixture"
      ? {
          "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(
            "http://127.0.0.1:5189",
          ),
          "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY":
            JSON.stringify("fixture-only"),
        }
      : {}),
    "import.meta.env.VITE_BUSINESS_NAME": JSON.stringify(name),
    "import.meta.env.VITE_TIME_ZONE": JSON.stringify(business.timeZone),
    "import.meta.env.VITE_CUTOFF_HOUR": JSON.stringify(
      String(business.cutoffHour),
    ),
    "import.meta.env.VITE_CURRENCY": JSON.stringify(business.currency),
    "import.meta.env.VITE_RECEIPT_CONTACT": JSON.stringify(
      business.receiptContact,
    ),
    "import.meta.env.VITE_SUPPORT_EMAIL": JSON.stringify(business.supportEmail),
  },

  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        name,
        short_name: name,
        display: "standalone",
        theme_color: "#193f34",
        background_color: "#f5f6f2",
        icons: [
          ...[192, 512].map((size) => ({
            src: "/icon-" + size + ".png",
            sizes: size + "x" + size,
            type: "image/png",
          })),
          {
            src: "/icon-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
          { src: "bakery.svg", sizes: "any", type: "image/svg+xml" },
        ],
      },
      workbox: {
        navigateFallback: "/index.html",

        cleanupOutdatedCaches: true,
        globPatterns: ["**/*.{js,html,css,jpg,png,woff2,svg,webmanifest}"],
        maximumFileSizeToCacheInBytes: 5000000,
      },
    }),
  ],
}));
