import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  registerStudioApis,
  renderStudioIndexHtml,
  getWallpaperApi,
  saveWallpaperApi,
  clearWallpaperApi,
} from '../sidecars/studio/main.mjs';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const cdp = require('../src/cdp.js');
const wallpaperCore = require('../src/wallpaper-core.js');

const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

async function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ryoku-test-'));
  try {
    return await fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('Ryoku 4 palettes, ASCII mascot, and wallpaper config validation work end-to-end', () => {
  const ryokuPalettes = [
    'ryoku-amaterasu-dark',
    'ryoku-void-dark',
    'ryoku-fedora-dark',
    'ryoku-nixos-dark',
  ];
  assert.equal(cdp.DEFAULT_CONFIG.palette, 'ryoku-amaterasu-dark');
  for (const pal of ryokuPalettes) {
    assert.equal(cdp.validateConfigSetting('palette', pal), true, `accepts ${pal}`);
    assert.equal(cdp.sanitizeConfig({ palette: pal }).palette, pal);
  }

  assert.equal(cdp.validateConfigSetting('mascot', 'ascii'), true);
  assert.equal(cdp.sanitizeConfig({ mascot: 'ascii' }).mascot, 'ascii');

  assert.equal(cdp.validateConfigSetting('wallpaperMode', 'preset'), true);
  assert.equal(cdp.validateConfigSetting('wallpaperMode', 'custom'), true);
  assert.equal(cdp.validateConfigSetting('wallpaperMode', 'invalid'), false);
  assert.equal(cdp.validateConfigSetting('wallpaperPreset', 'seigaiha'), true);
  assert.equal(cdp.validateConfigSetting('wallpaperPreset', 'torii-grid'), true);
  assert.equal(cdp.validateConfigSetting('wallpaperOpacity', 35), true);
  assert.equal(cdp.validateConfigSetting('wallpaperOpacity', 2), false);
  assert.equal(cdp.validateConfigSetting('wallpaperBlur', 12), true);
  assert.equal(cdp.validateConfigSetting('wallpaperBlur', 30), false);
  assert.equal(cdp.validateConfigSetting('wallpaperDim', 50), true);
  assert.equal(cdp.validateConfigSetting('wallpaperDim', 95), false);
  assert.equal(cdp.validateConfigSetting('wallpaperFit', 'tile'), true);

  const sanitized = cdp.sanitizeConfig({
    wallpaperMode: 'custom',
    wallpaperOpacity: 999,
    wallpaperBlur: -5,
    wallpaperDim: 120,
    ryokuKanji: false,
    ryokuTicks: false,
    ryokuGrain: false,
  });
  assert.equal(sanitized.wallpaperOpacity, cdp.DEFAULT_CONFIG.wallpaperOpacity);
  assert.equal(sanitized.wallpaperBlur, cdp.DEFAULT_CONFIG.wallpaperBlur);
  assert.equal(sanitized.wallpaperDim, cdp.DEFAULT_CONFIG.wallpaperDim);
  assert.equal(sanitized.ryokuKanji, false);
  assert.equal(sanitized.ryokuTicks, false);
  assert.equal(sanitized.ryokuGrain, false);
});

test('style.css and sidecar index.html define all 4 Ryoku editions and browser-hole-safe wallpaper guards', () => {
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src', 'style.css'), 'utf8');
  const sidecarHtml = fs.readFileSync(path.join(ROOT_DIR, 'sidecars', 'studio', 'index.html'), 'utf8');

  const expectedHex = [
    ['ryoku-amaterasu-dark', '#000000', '#cdc4ba', '#ce5e32'],
    ['ryoku-void-dark', '#05110a', '#c1cac4', '#6daf8c'],
    ['ryoku-fedora-dark', '#030f19', '#bfc9d1', '#6ea5cf'],
    ['ryoku-nixos-dark', '#0b0c1b', '#c4c6d2', '#9299d3'],
  ];

  for (const [id, bg, fg, accent] of expectedHex) {
    assert.match(css, new RegExp(`data-ag-cs-palette="${id}"[\\s\\S]*?--background:\\s*${bg}\\s*!important;`), `style.css bg for ${id}`);
    assert.match(css, new RegExp(`data-ag-cs-palette="${id}"[\\s\\S]*?--foreground:\\s*${fg}\\s*!important;`), `style.css fg for ${id}`);
    assert.match(css, new RegExp(`data-ag-cs-palette="${id}"[\\s\\S]*?--primary:\\s*${accent}\\s*!important;`), `style.css accent for ${id}`);
    assert.match(sidecarHtml, new RegExp(`:root\\[data-palette="${id}"\\][\\s\\S]*?--bg:\\s*${bg};`), `sidecar bg for ${id}`);
    assert.match(sidecarHtml, new RegExp(`:root\\[data-palette="${id}"\\][\\s\\S]*?--brand-accent:\\s*${accent};`), `sidecar accent for ${id}`);
  }

  // Browser-hole guard for wallpaper layer
  assert.match(
    css,
    /body\[data-has-browser-hole="true"\]\s+#ag-cs-wallpaper-layer[\s\S]*?display:\s*none\s*!important;/
  );
  // Ryoku architectural 2px border-radius rule exists
  assert.match(css, /data-ag-cs-palette\^="ryoku-"[\s\S]*?border-radius:\s*2px\s*!important;/);
});

test('wallpaper-core validates strict raster MIME allowlist, generates Japanese presets, and persists atomically', async () => {
  for (const preset of wallpaperCore.WALLPAPER_PRESETS) {
    const out = wallpaperCore.buildPresetWallpaperSvg(preset, 'ryoku-amaterasu-dark');
    assert.ok(out.dataUrl.startsWith('data:image/svg+xml;charset=utf-8,'));
  }

  // Reject unsafe or unsupported MIME types on custom upload
  assert.equal(wallpaperCore.validateCustomWallpaperDataUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=').ok, false);
  assert.equal(wallpaperCore.validateCustomWallpaperDataUrl('data:text/html;base64,PGgxPkZhaWw8L2gxPg==').ok, false);
  assert.equal(wallpaperCore.validateCustomWallpaperDataUrl('https://evil.example/a.png').ok, false);
  assert.equal(wallpaperCore.validateCustomWallpaperDataUrl(TINY_PNG_DATA_URL).ok, true);

  await withTempDir(async (dir) => {
    const empty = getWallpaperApi({ dataDir: dir });
    assert.equal(empty.ok, true);
    assert.equal(empty.hasCustom, false);

    let applied = null;
    const saved = await saveWallpaperApi(
      { dataUrl: TINY_PNG_DATA_URL, name: 'kyoto-night.png', activate: true },
      { dataDir: dir, applyConfig: async (patch) => { applied = patch; return { ok: true, config: { ...cdp.DEFAULT_CONFIG, ...patch } }; } }
    );
    assert.equal(saved.ok, true);
    assert.equal(saved.hasCustom, true);
    assert.equal(saved.name, 'kyoto-night.png');
    assert.deepEqual(applied, { wallpaperMode: 'custom' });

    const asset = wallpaperCore.resolveWallpaperAsset(
      { ...cdp.DEFAULT_CONFIG, wallpaperMode: 'custom', wallpaperOpacity: 40, wallpaperBlur: 6, wallpaperDim: 30, wallpaperFit: 'cover' },
      dir
    );
    assert.ok(asset);
    assert.equal(asset.mode, 'custom');
    assert.equal(asset.dataUrl, TINY_PNG_DATA_URL);
    assert.equal(asset.opacity, 40);
    assert.equal(asset.blur, 6);

    const cleared = await clearWallpaperApi(
      { nextMode: 'off' },
      { dataDir: dir, applyConfig: async (patch) => { applied = patch; return { ok: true, config: { ...cdp.DEFAULT_CONFIG, ...patch } }; } }
    );
    assert.equal(cleared.ok, true);
    assert.equal(cleared.cleared, true);
    assert.deepEqual(applied, { wallpaperMode: 'off' });
    assert.equal(getWallpaperApi({ dataDir: dir }).hasCustom, false);
  });
});

test('Sidecar registers authenticated POST-only wallpaper routes and buildConfigScriptExpression embeds preset wallpaperAsset', () => {
  const routes = new Map();
  registerStudioApis({ api(route, _handler, method) { routes.set(route, method); } });
  assert.equal(routes.get('/api/wallpaper/read'), 'POST');
  assert.equal(routes.get('/api/wallpaper/save'), 'POST');
  assert.equal(routes.get('/api/wallpaper/clear'), 'POST');

  const expr = cdp.buildConfigScriptExpression(
    { ...cdp.DEFAULT_CONFIG, palette: 'ryoku-void-dark', wallpaperMode: 'preset', wallpaperPreset: 'asanoha' },
    'test-hash'
  );
  assert.ok(expr.includes('"wallpaperAsset":'));
  assert.ok(expr.includes('data:image/svg+xml;charset=utf-8,'));
});

test('Sidecar SSR bootstrap injects dark palette/theme before preload.js and prevents pre-config theme flash', () => {
  const rawHtml = fs.readFileSync(path.join(ROOT_DIR, 'sidecars', 'studio', 'index.html'), 'utf8');

  const rendered = renderStudioIndexHtml(rawHtml, { palette: 'ryoku-amaterasu-dark' });
  assert.match(rendered, /<html lang="en" data-palette="ryoku-amaterasu-dark" data-theme="dark">/);
  const metaIdx = rendered.indexOf('<meta name="color-scheme" content="dark" />');
  const styleIdx = rendered.indexOf('<style id="ag-cs-ssr-theme">');
  const preloadIdx = rendered.indexOf('<script src="/preload.js"></script>');
  assert.ok(metaIdx > 0 && styleIdx > metaIdx && preloadIdx > styleIdx, 'SSR color-scheme and dark background must precede preload.js');
  assert.match(rendered, /background:#000000;color-scheme:dark;/);

  const voidRendered = renderStudioIndexHtml(rawHtml, { palette: 'ryoku-void-dark' });
  assert.match(voidRendered, /data-palette="ryoku-void-dark" data-theme="dark"/);
  assert.match(voidRendered, /background:#05110a;color-scheme:dark;/);

  const hostRendered = renderStudioIndexHtml(rawHtml, { palette: 'host' });
  assert.equal(hostRendered, rawHtml, 'Host palette must not inject forced data-palette');

  // Verify syncHostThemeAttr preserves SSR data-palette before /api/status resolves currentConfig.palette
  const fnMatch = rawHtml.match(
    /function parseColorLuminance\(raw\)[\s\S]*?function syncHostThemeAttr\(overrideBg\) \{[\s\S]*?\n    \}/
  );
  assert.ok(fnMatch);
  const attrs = new Map([['data-palette', 'ryoku-amaterasu-dark'], ['data-theme', 'dark']]);
  const rootEl = {
    className: '',
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.get(k) ?? null; },
    removeAttribute(k) { attrs.delete(k); },
  };
  const sandbox = {
    currentConfig: { language: 'en' },
    document: { documentElement: rootEl, body: { className: '' } },
    getComputedStyle: () => ({ getPropertyValue: () => '#ffffff', backgroundColor: 'rgb(255, 255, 255)' }),
    window: { matchMedia: () => ({ matches: true }) },
  };
  vm.runInNewContext(fnMatch[0], sandbox);
  sandbox.syncHostThemeAttr('#ffffff');
  assert.equal(rootEl.getAttribute('data-palette'), 'ryoku-amaterasu-dark', 'Must not strip SSR data-palette before /api/status loads');
  assert.equal(rootEl.getAttribute('data-theme'), 'dark', 'Must stay dark even if host sends #ffffff before config arrives');

  // Once config resolves to explicit host mode, data-palette is removed cleanly
  sandbox.currentConfig = { language: 'en', palette: 'host' };
  sandbox.syncHostThemeAttr('#ffffff');
  assert.equal(rootEl.getAttribute('data-palette'), null);
  assert.equal(rootEl.getAttribute('data-theme'), 'light');
});

test('Host CSS & runtime veil newly-inserted dark sidecar iframes until load to eliminate chat-switch white flash', () => {
  const css = cdp.readCss();
  assert.match(css, /\[data-ag-cs-palette\$="-dark"\]\s+\[data-testid="sidecar-iframe-slot"\]\s*\{[\s\S]*?color-scheme:\s*dark\s*!important;/);
  assert.match(css, /\[data-testid="sidecar-iframe-slot"\]\s*>\s*iframe\[data-ag-cs-iframe-loading="1"\]\s*\{[\s\S]*?opacity:\s*0\s*!important;/);

  const runtime = fs.readFileSync(path.join(ROOT_DIR, 'src', 'ui-runtime.js'), 'utf8');
  assert.match(runtime, /data-ag-cs-iframe-loading/);
  assert.match(runtime, /function veilNewSidecarIframe\(iframe\)/);
  assert.match(runtime, /veilAddedSidecarIframesInMutation/);
  assert.match(runtime, /clearAllVeiledSidecarIframes\(\)/);
});
