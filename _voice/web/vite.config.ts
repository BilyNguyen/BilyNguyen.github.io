import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// GitHub Pages không đặt được header nên CSP nằm trong thẻ meta. Chỉ thêm khi build vì máy chủ dev cần script nội tuyến.
const CSP = [
  "default-src 'self'",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.livekit.cloud wss://*.livekit.cloud",
  "media-src 'self' blob:",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

const csp: Plugin = {
  name: "csp",
  apply: "build",
  transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" }],
};

export default defineConfig({
  base: "/voice/",
  plugins: [react(), csp],
  // Bản build nằm ở /voice/ của repo để GitHub Pages phục vụ trực tiếp.
  build: { outDir: at("../../voice"), emptyOutDir: true, chunkSizeWarningLimit: 700 },
  server: { fs: { allow: [at("..")] } },
  test: { root: at(".."), include: ["web/src/**/*.test.ts", "supabase/**/*.test.ts"], testTimeout: 30000, hookTimeout: 30000 },
});
