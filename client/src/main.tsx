import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setupReplitCleanup } from "./lib/cleanupReplit";

// Start cleanup process to remove Replit development metadata
setupReplitCleanup();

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
