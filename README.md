# iMobsters: Revived

> [!IMPORTANT]
> **Copyright & Non-Commercial Fan Project Disclaimer**
>
> **iMobsters: Revived** is an unofficial, **not-for-profit fan remake** built strictly for fun and preservation. This project is **not** affiliated with, endorsed by, or sponsored by **Storm8, Inc.**
>
> All **iMobsters®** branding, trademarks, game title, and original extracted game assets (backgrounds, icons, audio, and intro video) belong **solely to Storm8, Inc.** See [NOTICE.md](NOTICE.md) and [LICENSE](LICENSE) for full details.

---

An offline-first TypeScript + React recreation of the classic 2009 mobile crime RPG **iMobsters 1.6.3**, rebuilt with local IndexedDB saves, a 54-rival procedural PvE AI city, custom dark-noir artwork, dual Mobile/Desktop layouts, Docker self-hosting, PWA support, and installable Android APK builds.

---

## Features

- **Classic Progression & 48 Missions**: Play through 8 criminal tiers (`Street Associate` → `International Syndicate`), earn up to 3 Mastery Stars per mission (`+1 SP` & `+2 Favor Points` per star), and hunt rare Loot drops.
- **3 Playable Classes & Skill Tree**: Start as **Tycoon** (`+10%` Real Estate income, faster Energy regen), **Muscle** (higher Attack & Stamina), or **Operative** (higher Defense & faster Health regen), spending level-up Skill Points across 5 stats.
- **14 Real Estate Properties (Lv 1–50)**: Scale hourly cash flow from Street Stands up to Professional Basketball Teams with `x1`/`x5`/`x10`/`Max` bulk buying and 50% refund selling.
- **Armory & Dark-Noir Artwork**: 26 Weapons, Protection items, and Vehicles plus 8 Loot drops and 6 multi-tier Achievement medals — all featuring custom centered dark-noir PNG cutouts (`public/assets/art/`).
- **Offline PvE Underworld (54 AI Rivals)**: Fight procedural rivals across 4 personalities (`Tycoon`, `Aggressive`, `Vengeful`, `Hunter`), claim Hitlist bounties, absorb retaliatory ambushes & Wall taunts, protect cash in the 10%-fee Bank Vault, and heal above the 20 HP floor at the Hospital.
- **Offline Simulation & Persistence**: Saves automatically to IndexedDB (Dexie) with offline income/regen/ambush catch-up when returning, plus full JSON save export/import.
- **The Godfather**: Earn Favor Points from levels, achievements, mission mastery, and daily `+5 FP` check-ins to spend on Hijacked Shipments, Cash, Stat Refills, `+1 Mob Member`, or Renaming.
- **Dual Responsive Experience**: Edge-to-edge native-feeling Mobile/PWA layout (with floating overlay toasts) alongside a 3-column Desktop Command Center.

---

## Play & Install

### Option 1: Android APK (Offline Mobile App)
1. Go to the **Releases** page on GitHub and download `iMobsters-Revived.apk`.
2. Open the `.apk` on your Android device (allow installs from your browser/file manager if prompted).
3. Play completely offline — all art, music, SFX, intro video, and IndexedDB saves live on your phone.

### Option 2: Self-Host with Docker
Includes a multi-stage `Dockerfile`, `nginx.conf` (with PWA headers & `/healthz`), and `docker-compose.yml`:

```bash
docker compose up -d
```

By default, the app serves on port `8080` (`http://localhost:8080`). Override the port with `IMOBSTERS_PORT=3000 docker compose up -d`.

> [!TIP]
> Mobile browsers require **HTTPS** (unless on `localhost`) to install a site as a standalone Home Screen PWA. Put Caddy, Nginx Proxy Manager, Tailscale Serve, or Cloudflare Tunnel with TLS in front of port `8080` when hosting on a LAN or server.

### Option 3: Local Development

**Prerequisites**: Node.js 20+ (`22` recommended)

```bash
npm install
npm run dev
```

Available scripts:
- `npm run dev` — Start local Vite development server
- `npm run test` — Run all Vitest engine unit tests (`src/engine/**/*.test.ts`)
- `npm run build` — Type-check (`tsc -b`) and build production + PWA bundle to `dist/`
- `npm run preview` — Preview the production `dist/` bundle locally

---

## Automated Android APK Builds

This repo uses **Capacitor** (`@capacitor/android`) and GitHub Actions:
- **CI** ([ci.yml](.github/workflows/ci.yml)): Runs `npm run test` and `npm run build` on every push to `main` and pull request.
- **Android APK Release** ([release-apk.yml](.github/workflows/release-apk.yml)): Pushing a version tag (e.g., `git tag v1.0.0 && git push origin v1.0.0`) automatically builds and attaches `iMobsters-Revived.apk` to a GitHub Release.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons
- **State & Persistence**: Zustand, Dexie (IndexedDB), `vite-plugin-pwa` (Workbox)
- **Testing**: Vitest
- **Packaging**: Docker + Nginx, Capacitor Android

---

## License & Attribution

- Original code & scripts: [GNU GPL-3.0](LICENSE)
- Third-party assets & trademarks: [NOTICE.md](NOTICE.md) — **Storm8, Inc.**
