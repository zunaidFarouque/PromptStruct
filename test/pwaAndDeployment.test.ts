import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('PWA & GitHub Pages Deployment Verification', () => {
  const rootDir = process.cwd();

  it('validates web app manifest structure and relative base paths', () => {
    const manifestPath = path.join(rootDir, 'public/manifest.webmanifest');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    expect(manifest.name).toContain('PromptStruct');
    expect(manifest.short_name).toBe('PromptStruct');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.display).toBe('standalone');
    expect(manifest.background_color).toBe('#171718');
    expect(manifest.theme_color).toBe('#171718');

    // Assert icons exist and include required sizes
    expect(manifest.icons.length).toBeGreaterThanOrEqual(4);
    const sizes = manifest.icons.map((i: any) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');

    const purposes = manifest.icons.map((i: any) => i.purpose);
    expect(purposes).toContain('any');
    expect(purposes).toContain('maskable');
  });

  it('verifies all icon files exist on disk with valid file headers', () => {
    const icon192 = path.join(rootDir, 'public/icons/icon-192.png');
    const icon512 = path.join(rootDir, 'public/icons/icon-512.png');
    const iconMaskable192 = path.join(rootDir, 'public/icons/icon-maskable-192.png');
    const iconMaskable512 = path.join(rootDir, 'public/icons/icon-maskable-512.png');
    const iconSvg = path.join(rootDir, 'public/icons/icon.svg');
    const favicon = path.join(rootDir, 'public/favicon.svg');

    expect(fs.existsSync(icon192)).toBe(true);
    expect(fs.existsSync(icon512)).toBe(true);
    expect(fs.existsSync(iconMaskable192)).toBe(true);
    expect(fs.existsSync(iconMaskable512)).toBe(true);
    expect(fs.existsSync(iconSvg)).toBe(true);
    expect(fs.existsSync(favicon)).toBe(true);

    // Assert PNG header signature: 89 50 4E 47
    const buf = fs.readFileSync(icon192);
    expect(buf[0]).toBe(0x89);
    expect(buf[1]).toBe(0x50);
    expect(buf[2]).toBe(0x4e);
    expect(buf[3]).toBe(0x47);
  });

  it('verifies service worker file exists and contains offline cache strategies', () => {
    const swPath = path.join(rootDir, 'public/sw.js');
    expect(fs.existsSync(swPath)).toBe(true);

    const swContent = fs.readFileSync(swPath, 'utf8');
    expect(swContent).toContain('CACHE_NAME');
    expect(swContent).toContain('addEventListener(\'install\'');
    expect(swContent).toContain('addEventListener(\'activate\'');
    expect(swContent).toContain('addEventListener(\'fetch\'');
    expect(swContent).toContain('skipWaiting()');
    expect(swContent).toContain('clients.claim()');
  });

  it('verifies vite.config.ts uses relative base path for GitHub Pages compatibility', () => {
    const viteConfigPath = path.join(rootDir, 'vite.config.ts');
    const viteConfig = fs.readFileSync(viteConfigPath, 'utf8');
    expect(viteConfig).toContain("base: './'");
  });

  it('verifies index.html has required PWA and mobile meta tags', () => {
    const htmlPath = path.join(rootDir, 'index.html');
    const html = fs.readFileSync(htmlPath, 'utf8');

    expect(html).toContain('rel="manifest"');
    expect(html).toContain('href="./manifest.webmanifest"');
    expect(html).toContain('name="theme-color"');
    expect(html).toContain('name="mobile-web-app-capable"');
    expect(html).toContain('name="apple-mobile-web-app-capable"');
    expect(html).toContain('rel="apple-touch-icon"');
  });

  it('verifies GitHub Actions deployment workflow is properly configured', () => {
    const workflowPath = path.join(rootDir, '.github/workflows/deploy.yml');
    expect(fs.existsSync(workflowPath)).toBe(true);

    const workflowContent = fs.readFileSync(workflowPath, 'utf8');
    expect(workflowContent).toContain('oven-sh/setup-bun');
    expect(workflowContent).toContain('actions/deploy-pages');
    expect(workflowContent).toContain('bun run build');
    expect(workflowContent).toContain('bun run test');
  });
});
