# Oru Labs website: how to edit

Short and simple. Read one part at a time.

---

## 1. How it works

- The website is a set of plain text files.
- You change them in a simple editor called **Pages CMS**.
- You click **Save**. The website updates in about 1 to 2 minutes.
- Your Oru Labs assistant can change the same files when you ask in chat.

The site is live at https://oru-labs.com and open to Google (since 14 Dec 2026).

---

## 2. Open the editor

1. Go to **app.pagescms.org**.
2. Sign in. (Michaël invites Valéria by email. She does not need a GitHub account.)
3. Pick the **Oru Labs** project.

On the left you see two things:

- **Pages**: the 6 pages of the site.
- **Settings**: price, hours, capacities, menu.

---

## 3. Settings (change once, changes everywhere)

| Field | What it does |
| --- | --- |
| Price per hour | The price on every page. |
| Opens / Closes | The opening hours on every page. |
| Capacities | Boardroom, standing, theatre, workshop numbers. |
| Amenities | WiFi, TV, kitchen, lift, terrace. |
| Booking link | Where every "Book the studio" button goes. Placeholder now. |
| Menu | The links at the top of the page. |
| Our four values | The 4 coloured tiles (Offline, Roots, Artisan, Small groups). |
| Valéria's quote | The quote and the name under it. |
| Website address | The web address: https://oru-labs.com. Do not change. |
| Preview mode | Off = live for Google (now). On = hidden from Google again. |
| Google Tag Manager ID | Now GTM-MVCHX5SK. Google Analytics 4 is set up inside Tag Manager. Empty = no tag code at all. |

**Magic words.** In any text you can write:

- `{price}` and the site shows **€60**
- `{hours}` and the site shows **9:00 to 22:00**
- `{capacities}` and the site shows **Boardroom 4 to 6, standing 14, theatre 10, workshop 8**

So if the price changes, change it **once** in Settings.

---

### The footer is the same on every page

There is one footer for the whole site. Every page uses it: Home, Studio, the 404 page, hidden pages when they come back, and new pages made in Pages.

To change it, edit it in one place:

- Links: **Settings**, **Menu** (the footer shows the same links as the top menu).
- Location, hours, price, tagline and the small footer note: **Settings**.
- Layout (for the assistant): src/components/Footer.astro, used by src/layouts/Base.astro.

Do not build a separate footer for one page.

## 4. A page

Every page has the same parts:

| Field | What it does |
| --- | --- |
| Page name | Name in the menu and the breadcrumb. |
| Confirmed | On or off. See part 5. |
| Google: page title | The blue title in Google. About 55 characters. |
| Google: page description | The grey text in Google. About 150 characters. |
| Hero title | The big title at the top. This is the most important text for Google. |
| Intro text | The text under the big title. |
| Buttons | The first one is the big button. The rest are text links. |
| Hero photo | The big photo. Pick or upload. |
| Photo description | Say what is in the photo. Google and blind visitors read this. |
| Sections | All the parts below the top. |

**Colour words.** Put words in stars to make them terracotta:
`Meeting room in Lisbon, *with a view* over Graça`

### Sections

- Drag a section up or down to change the order.
- Click **Add** to add a new section. Pick the type, for example **FAQ** or **Cards**.
- The **FAQ** section also feeds Google's question box. Keep answers short and true.

### Photos

- Click a photo field, then **Upload**. Photos go to the folder `src/media`.
- Big photos are fine. The site makes small, fast copies by itself.
- The site removes hidden photo data (like GPS) by itself.
- Always fill in the **Photo description**.

---

## 5. Hide a page, or bring it back

Tastings, Slow living, Gatherings and Hands-on are **hidden** for now. Their text is still saved.

- **Show this page on the site** off = the page has no web address (404) and every link to it disappears.
- To bring a page back: open it in **Pages**, switch **Show this page on the site** on, and Save.
- To put it in the top menu too: open **Settings**, **Menu**, add the page name and its link (like `/tastings-lisbon/`), and Save.
- The homepage is always on.

## 5b. Make a concept page live

Tastings, Gatherings and Hands-on are **concepts**. When they are shown:

- They show the pill **Concept, to confirm**.
- Google is told **not** to list them.
- They are **not** in the sitemap.

When an offer is real:

1. Open the page in **Pages**.
2. Change the texts: add the price, remove words like "to confirm" and "concept".
3. In the cards, switch off **Show the pill "Concept, to confirm"**.
4. Switch **Confirmed** to **on**.
5. Click **Save**.

The site then lists the page for Google, adds it to the sitemap, and removes the pill on the top and on the homepage tiles.

---

## 6. Make a new page

1. In **Pages**, click **Add an entry**.
2. The file name becomes the web address. Use search words, for example `team-offsite-lisbon`.
3. Leave **Confirmed** off until it is ready.
4. Add the page to the **Menu** in Settings if you want it at the top.

---

## 7. Rules for the text

- Brand name: **Oru Labs**. "Studio" is only the menu word for the meeting room.
- Location: only **Graça, near Miradouro da Senhora do Monte**. No street address.
- No private details: no phone, no bank or tax numbers.
- An offer without a price keeps the pill **Concept, to confirm**.

---

## 8. For the assistant (technical)

- Stack: Astro 7, static output, zero client JavaScript. The mobile menu is a native `<details>` element.
- Content: `src/content/pages/*.yml` (one file per page) and `src/content/site/settings.yml`. Schema: `src/content.config.ts`.
- Editor config: `.pages.yml`. Media: `src/media` (saved in content as `/src/media/<file>`).
- Build: `npm run build` (output `dist/`). Check: `npm run check:links` (links, anchors, one H1, canonical, JSON-LD, copy rules, image metadata).
- Deploy: `.github/workflows/deploy-pages.yml` runs on every push to `main` (every editor Save): build with `SITE_URL=https://oru-labs.com` (preview follows `settings.yml`), then the checks, then GitHub Pages. A failed check stops the deploy. CI uses the safe word list `scripts/copy-rules.ci.json`; the full list stays local and uncommitted.
- Site URL: `siteUrl` in `settings.yml` (or env `SITE_URL`). Now `https://oru-labs.com`, so the base is `/`. A sub-path would set the base (e.g. `https://example.github.io/repo` gives `/repo`). Custom domain: `public/CNAME` holds `oru-labs.com`. Preview switch: `preview` in `settings.yml` (or env `PREVIEW=true|false`).
- Links in content are written from the site root (`/meeting-room-lisbon/`). The `u()` helper adds the base path.
- Sitemap, `robots.txt` and `llms.txt` are generated from the content. Pages with `confirmed: false` get `noindex,follow` and are left out of the sitemap.
- Motion: CSS only (scroll-driven), off with "reduce motion", transform and opacity only.

---

## 9. Live site

**Live since 14 Dec 2026** at https://oru-labs.com/

- In **Settings**, `Preview mode` is **off**. Home and Studio are open to Google. `robots.txt` allows all and points to `/sitemap.xml`.
- The sitemap lists only pages that are shown and confirmed. Hidden and concept pages stay out.
- The 404 page is never listed.
- Analytics: Google Tag Manager (GTM-MVCHX5SK) is on every page. Set up Google Analytics 4 inside Tag Manager, not in the site.
- The repo is `mluckx/oru-labs` on GitHub.

**Saves go live by themselves.**

- Click **Save** in the editor. The site updates in about 1 to 2 minutes.
- Reload the page to see it. (Your browser may keep the old page for a minute.)

**If a change does not show up:**

1. Go to **github.com/mluckx/oru-labs** and click the **Actions** tab.
2. Look at the top line.
   - Green tick = done. Wait one minute, then reload.
   - Yellow dot = still working. Wait.
   - Red cross = it failed. The old version stays online, nothing breaks.
3. If it is red: click it to see the reason, or ask the Oru Labs assistant in chat. A common cause is a missing photo, or a banned word or an em dash in the text.

Still to decide:

- The real booking link.
- Valéria's quote, and the cacao and wine offers.
