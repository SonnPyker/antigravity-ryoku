'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const WALLPAPER_MODES = ['off', 'preset', 'custom'];
const WALLPAPER_PRESETS = ['seigaiha', 'asanoha', 'torii-grid', 'sumi-dots'];
const WALLPAPER_FITS = ['cover', 'contain', 'tile'];
const WALLPAPER_FILE_NAME = 'wallpaper.json';
const MAX_WALLPAPER_DATA_URL_LENGTH = 4 * 1024 * 1024;
const ALLOWED_WALLPAPER_MIME_RE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;

const EDITION_COLORS = {
  'ryoku-amaterasu-dark': { ink: '#cdc4ba', sun: '#ce5e32', paper: '#000000' },
  'ryoku-void-dark': { ink: '#c1cac4', sun: '#6daf8c', paper: '#05110a' },
  'ryoku-fedora-dark': { ink: '#bfc9d1', sun: '#6ea5cf', paper: '#030f19' },
  'ryoku-nixos-dark': { ink: '#c4c6d2', sun: '#9299d3', paper: '#0b0c1b' },
  'claude-dark': { ink: '#ececec', sun: '#d97757', paper: '#191919' },
  'obsidian-dark': { ink: '#f4f9ff', sun: '#4d6bfe', paper: '#13161d' },
  claude: { ink: '#161616', sun: '#c96442', paper: '#ffffff' },
  obsidian: { ink: '#131416', sun: '#4d6bfe', paper: '#fbfcff' },
  host: { ink: '#cdc4ba', sun: '#ce5e32', paper: '#000000' },
};

function getEditionColors(palette) {
  return EDITION_COLORS[palette] || EDITION_COLORS['ryoku-amaterasu-dark'];
}

function sha256Short(text) {
  return crypto.createHash('sha256').update(String(text || '')).digest('hex').slice(0, 16);
}

function encodeSvgDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

function buildPresetWallpaperSvg(preset, palette = 'ryoku-amaterasu-dark') {
  const safePreset = WALLPAPER_PRESETS.includes(preset) ? preset : 'seigaiha';
  const { ink, sun } = getEditionColors(palette);

  if (safePreset === 'seigaiha') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="48" viewBox="0 0 96 48">
      <g fill="none" stroke="${ink}" stroke-width="0.9" opacity="0.55">
        <path d="M0 48a24 24 0 0 1 48 0M6 48a18 18 0 0 1 36 0M12 48a12 12 0 0 1 24 0M18 48a6 6 0 0 1 12 0"/>
        <path d="M48 48a24 24 0 0 1 48 0M54 48a18 18 0 0 1 36 0M60 48a12 12 0 0 1 24 0M66 48a6 6 0 0 1 12 0"/>
        <path d="M-24 24a24 24 0 0 1 48 0M-18 24a18 18 0 0 1 36 0M-12 24a12 12 0 0 1 24 0"/>
        <path d="M24 24a24 24 0 0 1 48 0M30 24a18 18 0 0 1 36 0M36 24a12 12 0 0 1 24 0"/>
        <path d="M72 24a24 24 0 0 1 48 0M78 24a18 18 0 0 1 36 0M84 24a12 12 0 0 1 24 0"/>
      </g>
      <path d="M42 24a6 6 0 0 1 12 0" fill="none" stroke="${sun}" stroke-width="1" opacity="0.75"/>
    </svg>`;
    return { dataUrl: encodeSvgDataUrl(svg), recommendedFit: 'tile' };
  }

  if (safePreset === 'asanoha') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
      <g fill="none" stroke="${ink}" stroke-width="0.8" opacity="0.52">
        <path d="M0 0L80 80M80 0L0 80M40 0V80M0 40H80"/>
        <path d="M40 0L80 40L40 80L0 40Z"/>
        <path d="M40 0L53.3 26.7L80 40L53.3 53.3L40 80L26.7 53.3L0 40L26.7 26.7Z"/>
      </g>
      <circle cx="40" cy="40" r="1.8" fill="${sun}" opacity="0.85"/>
    </svg>`;
    return { dataUrl: encodeSvgDataUrl(svg), recommendedFit: 'tile' };
  }

  if (safePreset === 'torii-grid') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
      <defs>
        <pattern id="g" width="64" height="64" patternUnits="userSpaceOnUse">
          <path d="M64 0H0V64" fill="none" stroke="${ink}" stroke-width="0.6" opacity="0.16"/>
          <path d="M32 29v6M29 32h6" stroke="${ink}" stroke-width="0.6" opacity="0.22"/>
        </pattern>
      </defs>
      <rect width="1280" height="800" fill="url(#g)"/>
      <circle cx="960" cy="360" r="230" fill="none" stroke="${ink}" stroke-width="1" opacity="0.28"/>
      <circle cx="960" cy="360" r="150" fill="none" stroke="${sun}" stroke-width="1.2" opacity="0.45"/>
      <g fill="none" stroke="${ink}" stroke-width="2" opacity="0.42">
        <path d="M810 280 Q960 296 1110 280"/>
        <path d="M838 320 H1082"/>
        <path d="M884 288 V520 M1036 288 V520"/>
        <path d="M960 289 V320"/>
      </g>
      <path d="M826 274 Q960 290 1094 274" fill="none" stroke="${sun}" stroke-width="1.4" opacity="0.68"/>
      <g stroke="${ink}" stroke-width="1" opacity="0.35">
        <path d="M40 40h18M40 40v18M1240 40h-18M1240 40v18M40 760h18M40 760v-18M1240 760h-18M1240 760v-18"/>
      </g>
    </svg>`;
    return { dataUrl: encodeSvgDataUrl(svg), recommendedFit: 'cover' };
  }

  // sumi-dots
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
    <defs>
      <pattern id="d" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="12" cy="12" r="0.9" fill="${ink}" opacity="0.38"/>
      </pattern>
    </defs>
    <rect width="1200" height="800" fill="url(#d)"/>
    <circle cx="920" cy="400" r="300" fill="none" stroke="${ink}" stroke-width="0.9" stroke-dasharray="3 7" opacity="0.38"/>
    <circle cx="920" cy="400" r="210" fill="none" stroke="${sun}" stroke-width="1.1" opacity="0.48"/>
    <line x1="920" y1="60" x2="920" y2="740" stroke="${ink}" stroke-width="0.6" opacity="0.22"/>
    <line x1="580" y1="400" x2="1160" y2="400" stroke="${ink}" stroke-width="0.6" opacity="0.22"/>
  </svg>`;
  return { dataUrl: encodeSvgDataUrl(svg), recommendedFit: 'cover' };
}

function validateCustomWallpaperDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') {
    return { ok: false, error: 'invalid_type' };
  }
  const trimmed = dataUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'empty_payload' };
  }
  if (trimmed.length > MAX_WALLPAPER_DATA_URL_LENGTH) {
    return { ok: false, error: 'payload_too_large' };
  }
  const match = trimmed.match(ALLOWED_WALLPAPER_MIME_RE);
  if (!match) {
    return { ok: false, error: 'unsupported_mime_or_encoding' };
  }
  const mime = `image/${match[1]}`;
  const commaIdx = trimmed.indexOf(',');
  const b64 = commaIdx >= 0 ? trimmed.slice(commaIdx + 1) : '';
  const sizeBytes = Math.floor((b64.length * 3) / 4);
  return { ok: true, dataUrl: trimmed, mime, sizeBytes };
}

function sanitizeWallpaperName(name) {
  const clean = String(name || 'wallpaper')
    .replace(/[\r\n\0<>:"/\\|?*]+/g, ' ')
    .trim()
    .slice(0, 80);
  return clean || 'wallpaper';
}

function getWallpaperFilePath(dataDir) {
  return path.join(String(dataDir || ''), WALLPAPER_FILE_NAME);
}

function writeFileAtomic(filePath, content) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(dir, `.${path.basename(filePath)}.tmp.${process.pid}.${Date.now()}`);
  try {
    fs.writeFileSync(tmpPath, content, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {}
    throw err;
  }
}

function readWallpaperRecord(dataDir) {
  if (!dataDir) return null;
  const filePath = getWallpaperFilePath(dataDir);
  if (!fs.existsSync(filePath)) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!raw || typeof raw !== 'object') return null;
    const v = validateCustomWallpaperDataUrl(raw.dataUrl);
    if (!v.ok) return null;
    return {
      dataUrl: v.dataUrl,
      name: sanitizeWallpaperName(raw.name),
      mime: v.mime,
      sizeBytes: v.sizeBytes,
      hash: typeof raw.hash === 'string' && raw.hash ? raw.hash : sha256Short(v.dataUrl),
      updatedAt: Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : 0,
    };
  } catch {
    return null;
  }
}

function saveWallpaperRecord(dataDir, { dataUrl, name = 'wallpaper' } = {}) {
  if (!dataDir) return { ok: false, error: 'missing_data_dir' };
  const v = validateCustomWallpaperDataUrl(dataUrl);
  if (!v.ok) return { ok: false, error: v.error };
  const record = {
    dataUrl: v.dataUrl,
    name: sanitizeWallpaperName(name),
    mime: v.mime,
    sizeBytes: v.sizeBytes,
    hash: sha256Short(v.dataUrl),
    updatedAt: Date.now(),
  };
  writeFileAtomic(getWallpaperFilePath(dataDir), JSON.stringify(record));
  return { ok: true, record };
}

function clearWallpaperRecord(dataDir) {
  if (!dataDir) return { ok: true, cleared: false };
  const filePath = getWallpaperFilePath(dataDir);
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return { ok: true, cleared: true };
    }
    return { ok: true, cleared: false };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'unlink_failed' };
  }
}

function resolveWallpaperAsset(config, dataDir) {
  const cfg = config && typeof config === 'object' ? config : {};
  const mode = WALLPAPER_MODES.includes(cfg.wallpaperMode) ? cfg.wallpaperMode : 'off';
  if (mode === 'off') return null;

  const opacity = Number.isInteger(cfg.wallpaperOpacity)
    ? Math.max(5, Math.min(90, cfg.wallpaperOpacity))
    : 28;
  const blur = Number.isInteger(cfg.wallpaperBlur)
    ? Math.max(0, Math.min(24, cfg.wallpaperBlur))
    : 0;
  const dim = Number.isInteger(cfg.wallpaperDim)
    ? Math.max(0, Math.min(85, cfg.wallpaperDim))
    : 45;
  const requestedFit = WALLPAPER_FITS.includes(cfg.wallpaperFit) ? cfg.wallpaperFit : 'cover';

  if (mode === 'preset') {
    const preset = WALLPAPER_PRESETS.includes(cfg.wallpaperPreset) ? cfg.wallpaperPreset : 'seigaiha';
    const palette = typeof cfg.palette === 'string' ? cfg.palette : 'ryoku-amaterasu-dark';
    const built = buildPresetWallpaperSvg(preset, palette);
    const fit = cfg.wallpaperFit ? requestedFit : built.recommendedFit;
    return {
      mode: 'preset',
      preset,
      dataUrl: built.dataUrl,
      hash: sha256Short(`preset:${preset}:${palette}`),
      fit,
      opacity,
      blur,
      dim,
    };
  }

  const record = readWallpaperRecord(dataDir);
  if (!record) return null;
  return {
    mode: 'custom',
    name: record.name,
    dataUrl: record.dataUrl,
    hash: record.hash,
    fit: requestedFit,
    opacity,
    blur,
    dim,
  };
}

module.exports = {
  WALLPAPER_MODES,
  WALLPAPER_PRESETS,
  WALLPAPER_FITS,
  WALLPAPER_FILE_NAME,
  MAX_WALLPAPER_DATA_URL_LENGTH,
  buildPresetWallpaperSvg,
  validateCustomWallpaperDataUrl,
  sanitizeWallpaperName,
  getWallpaperFilePath,
  readWallpaperRecord,
  saveWallpaperRecord,
  clearWallpaperRecord,
  resolveWallpaperAsset,
};
