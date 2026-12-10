import type { APIRoute } from 'astro';
import { absolute, isPreview } from '../lib/site';
export const GET: APIRoute = async () => {
  const body = isPreview
    ? `# Preview build: not for search engines.\nUser-agent: *\nDisallow: /\n`
    : `User-agent: *\nAllow: /\n\nSitemap: ${absolute('/sitemap-index.xml')}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
