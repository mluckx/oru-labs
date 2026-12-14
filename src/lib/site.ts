import { getCollection, getEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';

export async function getSettings() {
  const e = await getEntry('site', 'settings');
  if (!e) throw new Error('Missing src/content/site/settings.yml');
  return e.data;
}
export type Settings = Awaited<ReturnType<typeof getSettings>>;

/** Pages that are on the site. Pages with \`published: false\` are hidden: no URL, no links, not in llms.txt. */
export async function getPages() {
  const all = await getCollection('pages');
  return all.filter((p) => p.id === 'index' || p.data.published !== false).sort((a, b) => a.data.order - b.data.order);
}

/** Paths of hidden pages (`published: false`), like "/tastings-lisbon/". Links to them are shown without a link. */
export async function getHiddenPaths(): Promise<Set<string>> {
  const all = await getCollection('pages');
  return new Set(all.filter((p) => p.id !== 'index' && p.data.published === false).map((p) => pagePath(p.id)));
}

/** mailto: link for booking requests (address, subject and prefilled text from settings). Empty when no booking email is set. */
export function bookingMailto(st: Settings): string {
  const b = st.booking;
  if (!b.email) return '';
  const q: string[] = [];
  if (b.emailSubject) q.push('subject=' + encodeURIComponent(b.emailSubject));
  if (b.emailBody) q.push('body=' + encodeURIComponent(b.emailBody.trimEnd().split(/\r?\n/).join('\r\n')));
  return `mailto:${b.email}${q.length ? '?' + q.join('&') : ''}`;
}

/** URL path for a page entry id. "index" is the homepage. */
export const pagePath = (id: string) => (id === 'index' ? '/' : `/${id}/`);

/** Fill {price}, {hours} and {capacities} from the site settings. */
export function fill(s: string | undefined, st: Settings): string {
  if (!s) return '';
  const caps = st.capacities.map((c, i) => `${i === 0 ? c.label : c.label.toLowerCase()} ${c.number}`).join(', ');
  return s
    .replaceAll('{price}', `${st.price.symbol}${st.price.amount}`)
    .replaceAll('{hours}', `${st.hours.opens} to ${st.hours.closes}`)
    .replaceAll('{capacities}', caps);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Escape text, then turn *words* into an accent span. */
export function accent(s: string | undefined, st: Settings, cls = 'amp'): string {
  return esc(fill(s, st)).replace(/\*([^*]+)\*/g, `<span class="${cls}">$1</span>`);
}
/** Plain text with the stars removed (for meta tags and JSON-LD). */
export const plain = (s: string | undefined, st: Settings) => fill(s, st).replace(/\*/g, '');

const media = import.meta.glob<{ default: ImageMetadata }>('/src/media/*.{jpg,jpeg,png,webp,avif}', { eager: true });
export function photo(path: string): ImageMetadata {
  const m = media[path];
  if (!m) throw new Error(`Photo not found: ${path}. Upload it in the editor (it goes to src/media).`);
  return m.default;
}

declare const __ORU_PREVIEW__: boolean;
declare const __ORU_SITE_URL__: string;
/** Preview mode: noindex,nofollow everywhere and robots.txt disallows all. Set in settings.yml (preview) or env PREVIEW. */
export const isPreview: boolean = __ORU_PREVIEW__;
/** Full site URL incl. any sub-path, e.g. https://oru-labs.com (settings.yml siteUrl or env SITE_URL). */
export const siteUrl: string = __ORU_SITE_URL__;

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/'); // "/" for oru-labs.com
/** Add the base path to a site link like "/meeting-room-lisbon/". Leaves #anchors, mailto: and full URLs alone. */
export function u(href: string | undefined): string {
  if (!href) return '';
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  if (BASE !== '/' && href.startsWith(BASE)) return href;
  return BASE + href.slice(1);
}

/** Full URL for a path. Accepts paths with or without the base. */
export function absolute(path: string, _st?: Settings) {
  let p = path;
  if (BASE !== '/' && p.startsWith(BASE)) p = '/' + p.slice(BASE.length);
  return new URL(p.replace(/^\//, ''), siteUrl.replace(/\/?$/, '/')).href;
}
