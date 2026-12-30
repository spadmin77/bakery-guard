import { useSyncExternalStore } from "react";
import { supabase } from "./api";

const fallback = "/bakery.svg";
const cacheKey = "business-logo:" + import.meta.env.VITE_SUPABASE_URL;
let current = fallback;
const nameKey = cacheKey + ":name";
let businessName: string = import.meta.env.VITE_BUSINESS_NAME;
export const getBusinessName = () => businessName;
export const useBusinessName = () => useSyncExternalStore(subscribe,getBusinessName);

try {
  businessName = localStorage.getItem(nameKey) || businessName;
  current = localStorage.getItem(cacheKey) || fallback;
} catch {
  /* Cache is optional. */
}
const listeners = new Set<() => void>();
let revision = 0;
let installManifest = "";
let installedLogo = "";
// Use square, padded icons for new installs without cropping wide artwork.
function updateInstallIcons(logo: string | null) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (!link || installedLogo === (logo || "")) return;
  installedLogo = logo || "";
  if (installManifest) URL.revokeObjectURL(installManifest);
  installManifest = "";
  if (!logo) {
    link.href = "/manifest.webmanifest";
    return;
  }
  const image = new Image();
  image.onload = () => {
    if (logo !== installedLogo) return;
    const icons = [192, 512].map((size) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const scale = size / Math.max(image.width, image.height);
      const w = image.width * scale,
        h = image.height * scale;
      canvas
        .getContext("2d")!
        .drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
      return {
        src: canvas.toDataURL(),
        sizes: size + "x" + size,
        type: "image/png",
      };
    });
    const name = businessName;
    const root = location.origin + "/";
    const manifest = {
      name,
      short_name: name,
      id: root,
      start_url: root,
      scope: root,
      display: "standalone",
      theme_color: "#193f34",
      background_color: "#f5f6f2",
      icons,
    };
    installManifest = URL.createObjectURL(
      new Blob([JSON.stringify(manifest)], {
        type: "application/manifest+json",
      }),
    );
    link.href = installManifest;
  };
  image.src = logo;
}
function apply(logo: string | null, name: string = businessName) {
  if (name !== businessName) installedLogo = "refresh";
  businessName = name;
  document.title = businessName;
  try {localStorage.setItem(nameKey,businessName)} catch { /* Optional cache */ }
  updateInstallIcons(logo);
  current = logo || fallback;
  try {
    if (logo) localStorage.setItem(cacheKey, logo);
    else localStorage.removeItem(cacheKey);
  } catch {
    /* Storage is optional. */
  }
  const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (favicon) {
    favicon.type = logo ? "image/png" : "image/svg+xml";
    favicon.href = current;
  }
  const apple = document.querySelector<HTMLLinkElement>(
    'link[rel="apple-touch-icon"]',
  );
  if (apple) apple.href = logo || "/icon-180.png";
  listeners.forEach((fn) => fn());
}
export async function refreshLogo() {
  const request = ++revision;
  const { data, error } = await supabase
    .from("business_branding")
    .select("*")
    .eq("singleton", true)
    .single();
  if (!error && data && request === revision) apply(data.logo, data.business_name || import.meta.env.VITE_BUSINESS_NAME);
}
export async function saveBusinessName(value: string) {
  const business_name = value.trim();
  if (!business_name || business_name.length>80) throw Error("Enter a business name of 1–80 characters.");
  const {data,error}=await supabase.from("business_branding").update({business_name}).eq("singleton",true).select("*").single();
  if (error || !data) throw Error("Unable to save. Check your connection and the business name migration.");
  revision++;
  apply(data.logo,data.business_name);
}
export async function saveLogo(file: File | null) {
  let logo: string | null = null;
  if (file) {
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 10 * 1024 * 1024
    )
      throw Error("Choose a PNG, JPEG or WebP under 10 MB.");
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      for (const side of [512, 384, 256, 192]) {
        const scale = Math.min(side / bitmap.width, side / bitmap.height, 1);
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        logo = canvas.toDataURL("image/png");
        if (logo.length <= 300000) break;
      }
    } finally {
      bitmap.close();
    }
  }
  const { error } = await supabase
    .from("business_branding")
    .update({ logo })
    .eq("singleton", true)
    .select("*")
    .single();
  if (error)
    throw Error(
      error.code === "PGRST205"
        ? "Apply the business branding SQL migration first."
        : "Unable to save the logo. Check owner access and connection.",
    );
  revision++;
  apply(logo);
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export const getLogo = () => current;
export const useLogo = () => useSyncExternalStore(subscribe, getLogo);
export function startBranding() {
  apply(current);
  void refreshLogo();
  let lastFocus = Date.now();
  window.addEventListener("focus", () => {
    if (Date.now() - lastFocus > 60000) {
      lastFocus = Date.now();
      void refreshLogo();
    }
  });
  window.addEventListener("online", () => void refreshLogo());
}
