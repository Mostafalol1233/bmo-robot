import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setupReplitCleanup } from "./lib/cleanupReplit";

// Start cleanup process to remove Replit development metadata
setupReplitCleanup();

// After a new deploy the browser/SW may still hold an old HTML shell that
// references old hashed chunks. Reload once to pick up the fresh build.
const CHUNK_RELOAD_KEY = "bmo-chunk-reload";
function reloadForFreshChunk() {
  try {
    if (sessionStorage.getItem(CHUNK_RELOAD_KEY) === "1") return;
    sessionStorage.setItem(CHUNK_RELOAD_KEY, "1");
    window.location.reload();
  } catch {
    window.location.reload();
  }
}
window.addEventListener("vite:preloadError", (event) => {
  (event as Event & { preventDefault?: () => void }).preventDefault?.();
  reloadForFreshChunk();
});
window.addEventListener("unhandledrejection", (event) => {
  const message = String((event.reason as { message?: string })?.message || event.reason || "");
  if (/dynamically imported module|ChunkLoadError|Loading chunk/i.test(message)) {
    reloadForFreshChunk();
  }
});
window.addEventListener("load", () => {
  try {
    sessionStorage.removeItem(CHUNK_RELOAD_KEY);
  } catch {
    // ignore
  }
});

// Installable PWA shell (also what PWABuilder/Bubblewrap wrap into an APK).
// Registered in production only so the Vite dev server never serves stale files.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Offline support is a bonus; never block the app on it.
    });
  });
}

createRoot(document.getElementById("root")!).render(<App />);
