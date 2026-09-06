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
- Dropdown navigation, section links, and a keyboard-accessible skip link.
- Website search with multi-word matching, useful empty results, safe text rendering, `/` shortcut, Enter to choose the first result, and Escape to close.
- Activity details and archives filtered by year or planned status.
- FAQ accordion and accessible modal focus handling.
- Photo viewer with previous/next buttons, arrow keys, swipe gestures, and Escape.
- Working email, telephone, and verified Facebook links.
- Local fonts, local images, lazy-loaded secondary images, and reduced-motion support.

## Edit the content

| File | Purpose |
| --- | --- |
| `index.html` | Page structure, introductory copy, navigation, and contact details |
| `styles.css` | Colors, typography, spacing, and responsive layout |
| `data.js` | Featured activities, archive entries, photos, captions, and FAQ answers |
| `script.js` | Navigation, search, modals, filters, and gallery interactions |
| `assets/` | Local logo, photo stills, fonts, and font licenses |

Add events and FAQ entries in `data.js`; search automatically includes activities and gallery records. No sign-up form or live registration is implied. Membership and assistance inquiries use the organization's contact links.

## Content and asset provenance

- Design reference: `ARMS website.png`, supplied by the user.
- Crest: the adjacent `armslogo.png` file, matching the supplied design.
- Member photographs: extracted stills from the adjacent `ARMS.mp4`. They depict the organization generally and are not represented as photographs of specific featured events. The original extraction timestamps are in `assets/frame-sources.json`.
- Planned activities: page 1 of `ARMS PLAN OF ACTIVITIES.pdf`. It specifies months but **no year or exact dates**; the site labels them as planned and instructs visitors to confirm details.
- Organizational responsibilities and assistance-request guidance: pages 3 and 6 of `ARMS-duties-responsibilities-and-dress-code.pdf`.
- Past activity references: the official [ARMS Facebook page](https://www.facebook.com/PUPSPCARMS/) and the [campus newspaper](https://cdnc.heyzine.com/files/uploaded/39ee8d16ed5e2c3bdd7df6cc585191de24468903-1.pdf). Individual entries link to their sources.
- Phone and email: supplied website reference. No Discord invite was supplied, so no invitation was invented.
- Fonts: DM Sans and Libre Caslon Display, distributed under their included SIL Open Font Licenses.

The source PDFs and video are not required to run the website and are not included in its deployment. Contact details and planned activities should be updated by the organization when they change.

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
