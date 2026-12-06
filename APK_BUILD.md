# Building the BMO Robot Android APK

The site is now a fully installable PWA (manifest + service worker + icons), so it
can be wrapped into a native Android APK without changing the web code. The PWA
must be served over HTTPS before wrapping, e.g. the Vercel deploy.

## Option 1: PWABuilder (no local Android tooling)

1. Deploy the latest `main` branch to Vercel so https://bmo-robot.vercel.app serves it.
2. Open https://www.pwabuilder.com and enter the site URL.
3. Choose **Android** -> **Generate package**.
4. Download the `.apk` (for testing) or `.aab` (for Google Play).
5. Sign the package with your keystore before publishing.

## Option 2: Bubblewrap CLI (local build)

Requirements: Node.js 18+, JDK 17, Android SDK build tools.

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://bmo-robot.vercel.app/manifest.webmanifest
bubblewrap build
```

The generated `app-release-signed.apk` installs on any Android device.

## What is already in the repo

- `client/public/manifest.webmanifest` - name, icons, standalone display, shortcuts.
- `client/public/sw.js` - offline app shell; skips `/api/`, cross-origin and
  range requests so chat, vision and audio streaming keep working.
- `client/src/main.tsx` - registers the service worker in production builds.
- `client/index.html` - mobile viewport with `viewport-fit=cover`, iOS and
  Windows install metadata.
- `client/src/components/BMO_IntegratedPortfolio.tsx` - shows an **INSTALL APP**
  button when the browser fires `beforeinstallprompt`.
