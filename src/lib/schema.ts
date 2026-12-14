import type { Settings } from './site';
import { absolute, pagePath, plain } from './site';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const pad = (t: string) => t.padStart(5, '0');

export function buildJsonLd(entry: any, st: Settings) {
  const d = entry.data;
  const url = absolute(pagePath(entry.id), st);
  const root = absolute('/', st);
  const orgId = `${root}#org`;
  const graph: any[] = [];

  const org = {
    '@type': 'Organization', '@id': orgId, name: st.siteName, url: root,
    logo: absolute('/logo/apple-touch-icon-oru-labs-swap.png', st),
    description: st.tagline,
  };
  const website = { '@type': 'WebSite', '@id': `${root}#website`, url: root, name: st.siteName, inLanguage: 'en', publisher: { '@id': orgId } };
  const webpage: any = {
    '@type': 'WebPage', '@id': `${url}#webpage`, url, name: plain(d.seo.title, st), description: plain(d.seo.description, st),
    inLanguage: 'en', isPartOf: { '@id': `${root}#website` },
  };

  if (entry.id === 'index') {
    graph.push(org, website, { ...webpage, about: { '@id': orgId } });
  } else {
    graph.push(org, website, webpage);
  }

  if (d.venue) {
    const max = Math.max(...st.capacities.map((c) => c.max));
    graph.push({
      '@type': ['LocalBusiness', 'EventVenue'],
      '@id': `${root}#studio`,
      name: `${st.siteName}, meeting room in Lisbon`,
      url,
      description: plain(d.seo.description, st),
      image: absolute('/og/oru-labs-og.jpg', st),
      parentOrganization: { '@id': orgId },
      ...(st.booking.email ? { email: st.booking.email } : {}),
      address: { '@type': 'PostalAddress', addressLocality: 'Graça, Lisbon', addressRegion: 'Lisboa', addressCountry: 'PT' },
      areaServed: { '@type': 'City', name: 'Lisbon' },
      priceRange: `${st.price.symbol}${st.price.amount} per ${st.price.unit} ${st.price.vatNote}`,
      maximumAttendeeCapacity: max,
      openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS, opens: pad(st.hours.opens), closes: pad(st.hours.closes) }],
      amenityFeature: st.amenities.map((n) => ({ '@type': 'LocationFeatureSpecification', name: n, value: true })),
      makesOffer: {
        '@type': 'Offer', name: 'Meeting room and workshop space hire',
        priceSpecification: { '@type': 'UnitPriceSpecification', price: st.price.amount, priceCurrency: st.price.currency, unitText: st.price.unit, valueAddedTaxIncluded: false },
      },
      knowsAbout: ['Meeting room Lisbon', 'Workshop space Lisbon', 'Meeting room with a view', 'Team offsite space Lisbon', 'Afterwork venue Lisbon'],
    });
    webpage.mainEntity = { '@id': `${root}#studio` };
  }

  const faq = d.sections.find((s: any) => s._block === 'faq');
  if (faq) {
    graph.push({
      '@type': 'FAQPage', '@id': `${url}#faq`,
      mainEntity: faq.items.map((q: any) => ({ '@type': 'Question', name: plain(q.question, st), acceptedAnswer: { '@type': 'Answer', text: plain(q.answer, st) } })),
    });
  }

  if (entry.id !== 'index') {
    const bc = {
      '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: st.siteName, item: root },
        { '@type': 'ListItem', position: 2, name: d.navLabel, item: url },
      ],
    };
    graph.push(bc);
    webpage.breadcrumb = { '@id': bc['@id'] };
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}
