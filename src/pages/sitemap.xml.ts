import type { APIRoute } from 'astro';
import { getPages, absolute, pagePath, isPreview } from '../lib/site';
// Only pages that are published and confirmed. Hidden and concept pages stay out. Empty in preview mode.
export const GET: APIRoute = async () => {
  const pages = isPreview ? [] : (await getPages()).filter((p) => p.data.confirmed);
  const urls = pages.map((p) => `  <url><loc>${absolute(pagePath(p.id))}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
