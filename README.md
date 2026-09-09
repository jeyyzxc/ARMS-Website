# ARMS community website

A responsive website based on the supplied ARMS layout, using **HTML, CSS, and plain JavaScript**. There is no framework, Java backend, database, or runtime package dependency.

## Open the website

Double-click `index.html` to run it directly in a modern browser. All images and fonts are local. Navigation, search, activity details, archives, FAQ, and photo viewing work without a backend. Facebook, email, and phone links open the appropriate external service.

For a local preview with Node.js installed:

```sh
npm start
```

Open the local address printed in the terminal (normally `http://127.0.0.1:4173`). Press Ctrl+C to stop it. To use a different port in PowerShell, run `$env:PORT = '4174'` before starting it.

## What works

- Responsive black-and-gold layout with a centered crest, welcome banner, member collage, featured activities, photo gallery, and footer.
- Widened silver/chrome metallic frame in the homepage hero, containing a perspective-aligned horizontal slideshow of 10 unique, upright group portraits. Every high-resolution photo is centered within a restrained filled crop so the angled frame opening has no unused space.
- Responsive vector wave dividers mark major section transitions across the Home, About, FAQ, Events, and Archives pages and match the color of the section that follows.
- Six additional, non-duplicated photographs and a user-controlled 21-second video in ARMS Moments.
- Dedicated Home, About, FAQ, Events, and Archives pages with shared navigation and a keyboard-accessible skip link.
- Inline header search that stays hidden until typing, then shows matching site content immediately. It supports multiple words, safe text rendering, the `/` shortcut, Enter to choose the first result, arrow-key navigation, and Escape to dismiss the results.
- Year-based archive folders that open into a responsive Pinterest-style masonry gallery with rounded photo cards.
- Persistent photo hearts and a full-screen archive viewer with previous/next arrows, keyboard and swipe navigation, Escape and backdrop closing, focus restoration, and page scroll locking.
- Event detail dialogs and a full archive page filtered by year or planned status.
- Searchable FAQ page with expandable answers.
- Carmy, a friendly animated ARMS guide with quick prompts, typed questions, keyboard controls, and local answers that work offline.
- Photo viewer with previous/next buttons, arrow keys, swipe gestures, and Escape.
- Working email, telephone, and verified Facebook links.
- Local fonts, local images, lazy-loaded secondary images, and reduced-motion support.

## Edit the content

| File | Purpose |
| --- | --- |
| `index.html` | Homepage structure, introductory copy, and photo gallery |
| `about.html`, `faq.html`, `events.html`, `archives.html` | Dedicated information and activity pages |
| `styles.css` | Colors, typography, spacing, and responsive layout |
| `pages.css` | Shared layouts for the dedicated pages |
| `data.js` | Featured activities, year-based archive collections, photos, captions, and FAQ answers |
| `script.js` | Navigation, search, modals, filters, and gallery interactions |
| `pages.js` | Shared search, FAQ, event, and archive interactions on dedicated pages |
| `carmy.js` | Carmy chatbot interface, keyboard behavior, and ARMS information responses |
| `assets/` | Local logo, photo stills, fonts, and font licenses |

Add events and FAQ entries in `data.js`; search automatically includes activities and gallery records. No sign-up form or live registration is implied. Membership and assistance inquiries use the organization's contact links.

## Content and asset provenance

- Design reference: `ARMS website.png`, supplied by the user.
- Carmy chatbot mascot: the user-supplied `Edi.png`, converted to a true transparent-background PNG and displayed in the launcher, chat header, and Carmy messages.
- Crest: the user-supplied `794017998_1103165455415250_6580369554359438081_n.jpg`, converted to a transparent PNG for the website.
- Homepage background portraits: the 10 user-supplied files added in September 2026. Each has a 1920-pixel web version plus its highest available source version for high-density displays; the sideways ceremony photo was rotated upright without changing its content.
- Archives and Moments photographs: 16 distinct images selected from the previously supplied photo files and optimized for the web.
- ARMS Moments video: the full user-supplied `ARMS.mp4`, converted from 4K/60 fps to a browser-friendly 720p/30 fps MP4 while retaining its audio.
- Member photographs: extracted stills from the adjacent `ARMS.mp4`. They depict the organization generally and are not represented as photographs of specific featured events. The original extraction timestamps are in `assets/frame-sources.json`.
- Planned activities: page 1 of `ARMS PLAN OF ACTIVITIES.pdf`. It specifies months but **no year or exact dates**; the site labels them as planned and instructs visitors to confirm details.
- Organizational responsibilities and assistance-request guidance: pages 3 and 6 of `ARMS-duties-responsibilities-and-dress-code.pdf`.
- Past activity references: the official [ARMS Facebook page](https://www.facebook.com/PUPSPCARMS/) and the [campus newspaper](https://cdnc.heyzine.com/files/uploaded/39ee8d16ed5e2c3bdd7df6cc585191de24468903-1.pdf). Individual entries link to their sources.
- Phone and email: supplied website reference. No Discord invite was supplied, so no invitation was invented.
- Social icons: Discord's official Clyde symbol and the Facebook brand mark from Font Awesome Free; the included license files cover their bundled source assets.
- Fonts: DM Sans and Libre Caslon Display, distributed under their included SIL Open Font Licenses.

The source PDFs, full-resolution photographs, and original 4K video are not required to run the website and are not included in its deployment. The optimized derived images and video are included. Contact details and planned activities should be updated by the organization when they change.

## Verify and build

Only development tools require installation:

```sh
npm install
npm run check
npm test
npm run build
```

Browser tests use installed Google Chrome by default, with desktop and mobile viewports. Set `PLAYWRIGHT_CHANNEL=msedge` to use Microsoft Edge instead. They cover navigation, search, focus handling, archives, the gallery, FAQ, accessibility, image loading, narrow layouts, and local server boundaries.

The build copies only the public HTML, CSS, JavaScript, image, and font files into `dist/`. That folder can be uploaded to any static website host. Node.js is needed only for the optional local server, build script, and tests; the deployed website is entirely static.
