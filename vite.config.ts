import { defineConfig, loadEnv } from "vite";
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
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const fixture = mode === "fixture";
  const id = env.VITE_SUPABASE_PROJECT_ID?.trim();
  const legacy = env.VITE_SUPABASE_URL?.trim();
  const url = fixture
    ? "http://127.0.0.1:5189"
    : id
      ? "https://" + id + ".supabase.co"
      : legacy;
  const key = fixture
    ? "fixture-only"
    : env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!fixture) {
    if (!url || !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url))
      throw Error(
        "Set VITE_SUPABASE_PROJECT_ID to the 20-character project reference.",
      );
    if (legacy && legacy !== url)
      throw Error("Remove the conflicting VITE_SUPABASE_URL before building.");
    if (!key || !/^sb_publishable_[A-Za-z0-9_-]{20,}$/.test(key))
      throw Error(
        "Set VITE_SUPABASE_PUBLISHABLE_KEY to this project's publishable key.",
      );
  }
  return {
    build: {
      rollupOptions: {
        output: { manualChunks: { supabase: ["@supabase/supabase-js"] } },
      },
    },
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(url),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(key),
      "import.meta.env.VITE_BUSINESS_NAME": JSON.stringify(name),
      "import.meta.env.VITE_TIME_ZONE": JSON.stringify(business.timeZone),
      "import.meta.env.VITE_CUTOFF_HOUR": JSON.stringify(
        String(business.cutoffHour),
      ),
      "import.meta.env.VITE_CURRENCY": JSON.stringify(business.currency),
      "import.meta.env.VITE_RECEIPT_CONTACT": JSON.stringify(
        business.receiptContact,
      ),
      "import.meta.env.VITE_SUPPORT_EMAIL": JSON.stringify(
        fixture ? "support@example.invalid" : business.supportEmail,
      ),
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
  };
});
