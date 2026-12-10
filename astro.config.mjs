// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';

// The site URL lives in ONE place: src/content/site/settings.yml (siteUrl), or env SITE_URL.
// It may include a sub-path: https://mluckx.github.io/oru-labs gives base "/oru-labs".
// For the real domain later, set siteUrl to e.g. https://oru-labs.com (base becomes "/").
const settings = parse(readFileSync('./src/content/site/settings.yml', 'utf8'));
const siteUrl = String(process.env.SITE_URL || settings.siteUrl).replace(/\/$/, '');
const { origin, pathname } = new URL(siteUrl);
const base = pathname === '/' ? '/' : pathname.replace(/\/$/, '');
// Preview switch: settings.yml "preview: true", or env PREVIEW=true/false (env wins).
const preview = process.env.PREVIEW !== undefined ? process.env.PREVIEW === 'true' : settings.preview === true;

// Concept pages with `confirmed: false` stay out of the sitemap (they are also noindex).
const hidden = readdirSync('./src/content/pages')
  .filter((f) => f.endsWith('.yml'))
  .filter((f) => parse(readFileSync(`./src/content/pages/${f}`, 'utf8')).confirmed !== true)
  .map((f) => `/${f.replace(/\.yml$/, '')}/`);

export default defineConfig({
  site: origin,
  base,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  compressHTML: true,
  devToolbar: { enabled: false },
  image: { responsiveStyles: false },
  vite: { define: { __ORU_PREVIEW__: JSON.stringify(preview), __ORU_SITE_URL__: JSON.stringify(siteUrl) } },
  integrations: [
    sitemap({
      filter: (page) => {
        if (preview) return false; // preview: empty sitemap
        const path = new URL(page).pathname.replace(base === '/' ? /^$/ : new RegExp('^' + base), '');
        return !hidden.includes(path) && !path.startsWith('/404');
      },
    }),
  ],
});
