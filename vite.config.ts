import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

const PORT = Number(process.env.PORT || 5173);

export default defineConfig({
  plugins: [
    react(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        // Long-lived vendor chunks: app code changes no longer invalidate the
        // big React/three payloads in the browser cache.
        manualChunks: {
          react: ["react", "react-dom"],
          three: ["three"],
        },
      },
    },
  },
  server: {
    port: PORT,
    strictPort: true,
    host: true,
    watch: {
      // Large media folders are served on demand; excluding them keeps the dev
      // watcher from indexing ~1,100 files / 220 MB at startup.
      ignored: ['**/public/voice/**', '**/public/songs/**', '**/public/licensed/**', '**/public/episodes/**'],
    },
    hmr: {
      port: PORT,
      clientPort: PORT,
      overlay: false,
    },
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
