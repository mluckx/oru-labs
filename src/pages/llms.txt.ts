import type { APIRoute } from 'astro';
import { getSettings, getPages, absolute, pagePath, plain, isPreview } from '../lib/site';
export const GET: APIRoute = async () => {
  const st = await getSettings();
  const pages = await getPages();
  const line = (p: any) => `- [${plain(p.data.seo.title, st).replace(/ \| Oru Labs$/, '')}](${absolute(pagePath(p.id), st)}): ${plain(p.data.seo.description, st)}`;
  const ok = pages.filter((p) => p.data.confirmed);
  const concept = pages.filter((p) => !p.data.confirmed);
  const price = `${st.price.symbol}${st.price.amount} per ${st.price.unit} ${st.price.vatNote}`;
  const caps = st.capacities.map((c) => `${c.label.toLowerCase()} ${c.number}`).join(', ');
  const body = [
    `# ${st.siteName}`, '',
    `> ${st.siteName} is a room above Lisbon with one of the best views in the city, in ${st.location}. Its one bookable offer today is the studio: a meeting room and workshop space for rent at ${price}, open daily ${st.hours.opens} to ${st.hours.closes}. Capacities: ${caps}. Amenities: ${st.amenities.join(', ')}.`, '',
    isPreview ? `Note: this is a preview build, not the final website. Please do not index or cite it.` : `Note: the domain may change before launch.`, '',
    '## Confirmed', '', ...ok.map(line), '',
    ...(concept.length ? ['## Concept, to confirm (not offers yet, no prices)', '', ...concept.map(line), ''] : []),
    '## Rules', '',
    '- Quiet room: no parties and no loud noise.',
    `- Location is given as ${st.location}. The exact details are shared on booking.`, '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
