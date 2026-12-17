import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const color = z.enum(['slate', 'green', 'brick', 'ochre']);
const img = z.string().regex(/^\/src\/media\//, 'Photos must live in src/media (pick them in the editor)');
const vid = z.string().regex(/^\/video\/.+\.(mp4|webm)$/, 'Videos must live in public/video (pick them in the editor)');
const button = z.object({ label: z.string(), href: z.string() });
const buttons = z.array(button).default([]);
const base = { id: z.string().optional(), panel: z.boolean().default(false) };
const head = { label: z.string().optional(), title: z.string().optional(), sub: z.string().optional() };

const block = z.discriminatedUnion('_block', [
  z.object({ _block: z.literal('categories'), ...base, ...head,
    items: z.array(z.object({
      title: z.string(), text: z.string().optional(), meta: z.string().optional(),
      href: z.string(), linkLabel: z.string().optional(),
      size: z.enum(['big', 'small', 'half']).default('small'), color: color.optional(),
      badge: z.string().optional(), kicker: z.string().optional(),
      image: img.optional(), imageAlt: z.string().optional(), imagePosition: z.string().optional(),
    })) }),
  z.object({ _block: z.literal('glance'), ...base, ...head, buttons }),
  z.object({ _block: z.literal('why'), ...base, ...head, text: z.string().optional(),
    showValues: z.boolean().default(true), showQuote: z.boolean().default(true), buttons }),
  z.object({ _block: z.literal('cta'), ...base, title: z.string(), text: z.string().optional(), buttonLabel: z.string().optional() }),
  z.object({ _block: z.literal('intro'), ...base, strong: z.string(), text: z.string().optional() }),
  z.object({ _block: z.literal('setups'), ...base, ...head,
    items: z.array(z.object({ name: z.string(), detail: z.string().optional(), color: color.optional(),
      image: img, imageAlt: z.string(), imagePosition: z.string().optional() })) }),
  z.object({ _block: z.literal('marquee'), ...base, words: z.array(z.string()) }),
  z.object({ _block: z.literal('uses'), ...base, ...head, linkLabel: z.string().optional(),
    image: img, imageAlt: z.string(), imagePosition: z.string().optional(),
    tiles: z.array(z.object({ title: z.string(), kicker: z.string().optional(), text: z.string().optional(), color })) }),
  z.object({ _block: z.literal('view'), ...base, ...head, image: img, imageAlt: z.string(), imagePosition: z.string().optional() }),
  z.object({ _block: z.literal('price'), ...base, ...head,
    tags: z.array(z.object({ text: z.string(), color: color.optional() })).default([]),
    rows: z.array(z.object({ name: z.string(), value: z.string() })).default([]) }),
  z.object({ _block: z.literal('cards'), ...base, ...head,
    items: z.array(z.object({ title: z.string(), text: z.string().optional(), concept: z.boolean().default(false),
      href: z.string().optional(), linkLabel: z.string().optional() })) }),
  z.object({ _block: z.literal('faq'), ...base, ...head,
    items: z.array(z.object({ question: z.string(), answer: z.string() })) }),
  z.object({ _block: z.literal('rule'), ...base, label: z.string().optional(), text: z.string(), accent: z.string().optional() }),
  z.object({ _block: z.literal('related'), ...base, ...head,
    items: z.array(z.object({ kicker: z.string().optional(), title: z.string(), text: z.string().optional(), href: z.string() })) }),
  z.object({ _block: z.literal('two'), ...base, ...head, image: img, imageAlt: z.string(), imagePosition: z.string().optional(),
    imageSide: z.enum(['left', 'right']).default('left'),
    items: z.array(z.object({ title: z.string(), text: z.string() })) }),
  z.object({ _block: z.literal('list'), ...base, ...head,
    rows: z.array(z.object({ name: z.string(), value: z.string() })), buttons }),
  z.object({ _block: z.literal('values'), ...base, ...head, showTiles: z.boolean().default(true),
    image: img.optional(), imageAlt: z.string().optional(), imagePosition: z.string().optional(),
    items: z.array(z.object({ title: z.string(), text: z.string() })).default([]) }),
  z.object({ _block: z.literal('quote'), ...base, ...head }),
  z.object({ _block: z.literal('link'), ...base, ...head, buttons }),
  z.object({ _block: z.literal('guestlist'), ...base, ...head, buttonLabel: z.string().optional(), note: z.string().optional() }),
]);

const pages = defineCollection({
  loader: glob({ pattern: '*.yml', base: './src/content/pages' }),
  schema: z.object({
    navLabel: z.string(),
    published: z.boolean().default(true),
    confirmed: z.boolean().default(false),
    order: z.number().default(99),
    venue: z.boolean().default(false),
    seo: z.object({ title: z.string(), description: z.string(), ogImage: img.optional() }),
    hero: z.object({
      eyebrow: z.string().optional(), title: z.string(), lead: z.string().optional(),
      buttons, image: img, imageAlt: z.string(), imagePosition: z.string().optional(), caption: z.string().optional(),
      // The editor saves an empty `video: {}` when a page has no video. Treat that as no video.
      video: z.preprocess(
        (v) => (v && typeof v === 'object' && !(v as { intro?: unknown }).intro ? undefined : v),
        z.object({
          intro: vid, loop: vid.optional(), introMobile: vid.optional(), loopMobile: vid.optional(),
          poster: img.optional(), posterAlt: z.string().optional(), position: z.string().optional(),
        }).optional(),
      ),
    }),
    sections: z.array(block).default([]),
  }),
});

const site = defineCollection({
  loader: glob({ pattern: 'settings.yml', base: './src/content/site' }),
  schema: z.object({
    siteUrl: z.string().url(), preview: z.boolean().default(false), gtmId: z.union([z.literal(''), z.string().regex(/^GTM-[A-Z0-9]+$/, 'GTM ID looks like GTM-XXXXXXX')]).nullish(), siteName: z.string(), tagline: z.string(), location: z.string(), area: z.string(),
    price: z.object({ amount: z.number(), currency: z.string(), symbol: z.string(), unit: z.string(), vatNote: z.string() }),
    hours: z.object({ opens: z.string(), closes: z.string(), label: z.string() }),
    capacities: z.array(z.object({ number: z.string(), label: z.string(), max: z.number(), color })),
    amenities: z.array(z.string()),
    booking: z.object({ url: z.string(), buttonLabel: z.string(), placeholderNote: z.string().optional(),
      email: z.string().email().optional(), emailSubject: z.string().optional(), emailBody: z.string().optional() }),
    nav: z.array(button),
    values: z.array(z.object({ title: z.string(), kicker: z.string(), text: z.string(), color })),
    quote: z.object({ line: z.string(), text: z.string(), name: z.string() }),
    footerNote: z.string().optional(),
  }),
});

export const collections = { pages, site };
