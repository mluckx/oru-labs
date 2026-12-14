// @ts-check
import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

// The site URL lives in ONE place: src/content/site/settings.yml (siteUrl), or env SITE_URL.
// It may include a sub-path: https://example.github.io/repo gives base "/repo".
// Now https://oru-labs.com, so base is "/".
const settings = parse(readFileSync('./src/content/site/settings.yml', 'utf8'));
const siteUrl = String(process.env.SITE_URL || settings.siteUrl).replace(/\/$/, '');
const { origin, pathname } = new URL(siteUrl);
const base = pathname === '/' ? '/' : pathname.replace(/\/$/, '');
// Preview switch: settings.yml "preview: true", or env PREVIEW=true/false (env wins).
const preview = process.env.PREVIEW !== undefined ? process.env.PREVIEW === 'true' : settings.preview === true;

export default defineConfig({
  site: origin,
  base,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  compressHTML: true,
  devToolbar: { enabled: false },
  image: { responsiveStyles: false },
  vite: { define: { __ORU_PREVIEW__: JSON.stringify(preview), __ORU_SITE_URL__: JSON.stringify(siteUrl) } },
  // Sitemap: src/pages/sitemap.xml.ts (only published and confirmed pages; empty in preview).
});
