# Ryoku Studio (`antigravity-ryoku`)

> **力と美のために** — *For the sake of power and beauty.*
>
> An **ASCII minimalist & Japanese editorial UI plugin** for **Google Antigravity Desktop**, inspired by [ryoku.dev](https://ryoku.dev/) and forked from [eosglyph/agy-claude-studio](https://github.com/eosglyph/agy-claude-studio) (MIT).

Runs in memory over Antigravity's Chrome DevTools Protocol (`--remote-debugging-port=0`) — zero edits to Antigravity installation files, clean 1-click disable/restore anytime.

---

## Highlights

### 1. Four Authentic `ryoku.dev` Editions (Forced Dark)
Switch palettes live in **Ryoku Studio → Settings → Basics** (works consistently regardless of host light/dark mode):

| Edition | Kanji | Paper (`--background`) | Raised (`--card`) | Bone Ink (`--foreground`) | Signal (`--primary`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Ryoku Amaterasu** *(default)* | 天照 | `#000000` | `#0a0a0a` | `#cdc4ba` | `#ce5e32` |
| **Ryoku Void** | 虚無 | `#05110a` | `#0b1a12` | `#c1cac4` | `#6daf8c` |
| **Ryoku Fedora** | 青嵐 | `#030f19` | `#081824` | `#bfc9d1` | `#6ea5cf` |
| **Ryoku NixOS** | 紫雲 | `#0b0c1b` | `#131527` | `#c4c6d2` | `#9299d3` |

*(All 5 upstream palettes — Obsidian Light/Dark, Claude Light/Dark, and Host Native — remain available.)*

### 2. ASCII Minimalist & Japanese Editorial Architecture
- **Razor-sharp geometry**: `2px` architectural corners, `1px` hairline borders, flat high-contrast surfaces, tabular monospace numbers (`tnum`), and `Fraunces` / `Space Grotesk` / `Space Mono` / `Noto Sans JP` typography.
- **Toggleable Ryoku Ornaments** (`Settings → Appearance`):
  - **Kanji Watermark & Marginalia** (`力 / 無 / 嵐 / 雲` + vertical `力と美のために`)
  - **1px Registration Corner Ticks** (`┌ ┐ └ ┘` on Home card & Composer)
  - **Editorial Film Grain** (subtle 4.2% paper noise overlay)
  - **Minimalist ASCII Companion** (`[•_•]` / `[✦_✦]` / `[>_<]`, optional under `Mascot`)
- **60 FPS Interactive ASCII Wave Field**:
  - Smooth ambient drift + mouse-hover (`pointermove`) and click ripples using geometric ASCII glyphs (`·.:+-=┌┐└┘╱╲01`) with sparse Kanji sparks.
  - Renders on both **New Chat (Home)** and subtly behind **Active Conversations** (`opacity: 0.44`).
  - **Automatically turns off when a Custom Wallpaper is active** so your image stays clean.

### 3. Browser-Hole-Safe Wallpaper Switcher
Configure in **Ryoku Studio → Settings → Basics → Workspace Wallpaper**:
- **4 Built-in Japanese SVG Presets** (zero disk bloat, auto-tinted to the active Ryoku edition):
  - `Seigaiha (青海波)` · `Asanoha (麻の葉)` · `Torii Grid (鳥居)` · `Sumi Dots (墨点)`
- **Custom Local Image Upload** (`PNG / JPEG / WebP / GIF`):
  - Client-side `<canvas>` resize/compression (max `2560px`, strict raster MIME allowlist), saved atomically to `PLUGIN_DATA/wallpaper.json` (never bloats `config.json`).
- **Live Controls**: `Opacity (5%–90%)`, `Blur (0–24px)`, `Dark Scrim (0%–85%)`, `Fit (Cover / Contain / Tile)`.
- **Antigravity v2.37+ Browser-Hole Safe**: automatically hides over `[data-has-browser-hole="true"]` so Electron WebContentsView browser previews stay unoccluded.

### 4. Bloat-Free Defaults & Compact Plan Usage Card
- **English by default** (`language: "en"` — keeps Antigravity's native UI intact; 5 languages remain optional).
- **Native Model & Effort Pickers by default** (Periodic Table, Orchestrator switch, rainbow context bar, `#T` turn badges, and Clawd crab are all OFF by default — toggle any back on in Settings).
- **Compact 2-Row Usage Card**: click the minimal circular ring icon at the bottom-right of the composer to view `5-hour limit` + `Weekly / Session` bars at a glance, with `View all →` to expand full breakdown when needed.
- **Minimal Sidecar Header**: clean `Chat | Tools | Settings` tab bar without top banner clutter.

---

## Interactive Browser Preview

Open [mockup-ryoku-antigravity.html](mockup-ryoku-antigravity.html) directly in any browser to preview all 4 Ryoku editions, Home/Chat views, interactive ASCII wave, and live Wallpaper Switcher before installing.

---

## Quick Install

### Requirements
- **Google Antigravity Desktop `2.33.1+`** (tested through `2.37.x`) launched with `--remote-debugging-port=0`
- **Node.js `>= 22`** (zero third-party npm dependencies)

### Windows (PowerShell)
```powershell
git clone https://github.com/SonnPyker/antigravity-ryoku.git "$env:USERPROFILE\.gemini\config\plugins\agy-claude-studio"
```
Then fully quit Antigravity (including tray icon) and relaunch with `--remote-debugging-port=0` (or run `npm run launch` from the plugin folder). Enable/disable anytime under **Customizations → Plugins → Ryoku Studio**.

### macOS / Linux
```bash
git clone https://github.com/SonnPyker/antigravity-ryoku.git "$HOME/.gemini/config/plugins/agy-claude-studio"
```

### Run Tests
```bash
npm test
```

---

## Credits & License

- **Design Inspiration**: [ryoku.dev](https://ryoku.dev/) (*Ryoku 1.0 Amaterasu*)
- **Upstream Plugin Base**: [eosglyph/agy-claude-studio](https://github.com/eosglyph/agy-claude-studio) (evolved from [0DNANCY/agy-claude-style](https://github.com/0DNANCY/agy-claude-style))
- **License**: [MIT](LICENSE)
