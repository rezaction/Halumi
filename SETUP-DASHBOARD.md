# Dashboard setup (one time, about 30 minutes)

The dashboard lives at `/admin/` behind your Cloudflare Access login. It is one app with a menu on the left (a bottom tab bar on phones):

- **Overview**: counts, shortcuts and the latest changes.
- **Website sections** (18 of them, numbered from the header down to the footer): brand name and logo, header and menu, each block of the home page, the call-to-action band, footer, contact details, page titles for Google, tracking and demo mode. Every text has an English and an Indonesian box.
- **Content**: articles, products and prices, product categories, portfolio projects, testimonials. Add, edit, delete.
- **Photos**: replace any photo. It is shrunk and converted to WebP in the browser and cropped to the 3:2 slot when the site builds.
- **Inquiries**: messages from the contact form (status, notes, search, CSV).

Saving commits to your GitHub repository and Cloudflare rebuilds the site in about 1 to 2 minutes. Text you leave unchanged keeps the standard wording, so you only store what you edit (`content/site.json`, `content/pages.json`).

Who can sign in needs **both**: an email allowed in Cloudflare Access (step 3) **and** a GitHub account with write access to the repository (step 2). Access protects the pages; GitHub decides who may change content.

## 1. Publish from GitHub to Cloudflare Pages

1. Push this folder to a GitHub repository (private is fine). Note its name, like `yourname/halumi-website`.
2. Cloudflare > Workers & Pages > Create > Pages > Connect to Git. Pick the repository.
3. Framework preset: None. **Build command: `npm install && npm run build`**. **Build output directory: `public`**.
4. Nothing to edit in the code: the dashboard asks for the repository name (like `yourname/halumi-website`) the first time you sign in and remembers it in that browser. If you prefer, put it in `public/admin/config.js` (`repo`).

The build does two things: `node scripts/images.mjs` turns uploaded photos into WebP, then `python3 scripts/build.py` writes every page from `content/`. (The build image ships with Node and Python. If a build ever complains about Python, add the variable `PYTHON_VERSION` = `3.11`.)

## 2. GitHub login for the dashboard

1. GitHub > Settings > Developer settings > OAuth Apps > New OAuth App.
2. Homepage URL: `https://YOUR-DOMAIN`. Authorization callback URL: `https://YOUR-DOMAIN/oauth/callback`.
3. Copy the Client ID, create a Client secret.
4. Cloudflare Pages > your project > Settings > Variables and Secrets: add `GITHUB_CLIENT_ID` (text) and `GITHUB_CLIENT_SECRET` (secret).
5. Add each editor's GitHub account as a collaborator with Write access on the repository.

## 3. Cloudflare Access (the main login)

1. Cloudflare dashboard > Zero Trust > Access > Applications > Add an application > Self-hosted.
2. Add three paths on your domain: `/admin/*`, `/api/admin/*`, `/oauth/*`.
3. Policy: Allow, Include > Emails: the people who may use the dashboard. The default one-time PIN login (a code sent by email) needs no extra setup. The free plan covers up to 50 users.
4. After saving, open the application and copy its **Application Audience (AUD) Tag**. Your **team domain** is shown in Zero Trust > Settings (like `yourteam.cloudflareaccess.com`).
5. Add to Pages variables: `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD`.

Safety net: the site also checks the Access token itself. If these two variables are missing, `/admin/*`, `/api/admin/*` and `/oauth/*` refuse everyone (HTTP 503) rather than opening up.

## 4. Inquiry inbox database

1. Cloudflare > Storage & Databases > D1 > Create database, name `halumi-inquiries`.
2. Open it > Console, paste the contents of `migrations/0001_inquiries.sql`, run it.
3. Pages project > Settings > Bindings > Add > D1 database. Variable name **`DB`**, pick `halumi-inquiries`. Redeploy.
4. Email notifications still work the same way (`SETUP-TRACKING.md`, section 1). The database is stored in addition to email or webhook.

## 5. First check

1. Open `https://YOUR-DOMAIN/admin/`. You should get the Access email-code screen, then the dashboard home. Press Sign in with GitHub (enter the repository name once).
2. Open section 3 (Home: Hero), change the headline, press Save and publish, wait 1 to 2 minutes, reload the site.
3. Send a test inquiry from the Contact page. It should appear in `/admin/inbox/`.

## How photos work

Open **Photos**, pick the slot (for example "production floor"), choose any JPG, PNG or WebP of any size and press Save and publish. In the browser it is shrunk (longest side 2400 px) and converted to WebP. During the site build each photo is also corrected for phone rotation, cropped to the 3:2 slot (following the most detailed part), limited to 1600 px wide, and an 800 px version is made for phones. Slots without a photo keep the dashed placeholder. A broken upload is skipped with a warning in the build log and the site still deploys.

## Day-to-day notes

- **New article, product, category or project**: Content, pick the type, New. Fill English and Indonesian. The address is made from the title and cannot be changed afterwards. The page appears in menus, lists and the sitemap.
- **Delete** removes the page on the next build. A category that still has products or projects cannot be deleted.
- **Brand name and logo**: section 1. The name changes everywhere, in both languages. A logo image replaces the text in the header; empty shows the name as text.
- **Page titles and Google descriptions**: section 17 lists every page.
- **Go live**: section 18 (Tracking & demo mode), turn demo mode off. This removes the marquee and lets Google index the site. Also set the real website address (section 1) and contact details (section 16).
- **Text inside long pages** (About, Services, How It Works, legal paragraphs) is still in `scripts/build_en.py` and `scripts/build_id.py`; their titles and banners are editable in section 17.
- **If something fails**: the red message names the problem. "Changed somewhere else" means another editor saved the same page first; reload and apply your edit again.
- Local preview: `npm install && npm run build`, then `python3 -m http.server 8080 --directory public`.
