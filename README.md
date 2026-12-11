# MAPCOTI website

Plain HTML/CSS/JS site, plus a registration backend and a small News and Gallery editor that run on Cloudflare Pages with two D1 databases.

| Folder / file | What it is |
|---|---|
| `public/` | The website. Edit these HTML files to change text; images are in `public/assets/img/`. |
| `functions/` | Registration form, `/admin`, and the News and Gallery pages. |
| `schema.sql` | Member database tables. |
| `content.sql` | News and gallery database tables, with the current five photos. |
| `wrangler.toml` | Cloudflare settings. |

Each page has its own copy of the header and footer, so a menu change must be made in every HTML file.
In `public/news-updates/` and `public/gallery/`, keep the `<!--cms-->` markers: published content is placed between them.

## Hosting options

| Option | Cost | Good | Watch out for |
|---|---|---|---|
| **Cloudflare Pages + D1 (this project)** | Free | One account, no pausing, your domain is already on Cloudflare DNS | 500 MB per database; no spreadsheet-style editor, so use `/admin` |
| Cloudflare Pages or GitHub Pages + Supabase | Free | Friendly table editor, 1 GB file storage | Free projects pause after about a week of low activity; the form code would need rewriting |
| GitHub Pages alone | Free | Simple | Cannot run the form or store data; GitHub restricts using it to run a business site |

Capacity: receipts are stored in the database. Photos are shrunk automatically, so expect room for a few thousand applications, or about 300 if every one were a 1.5 MB PDF.

Free-plan limits change. Check them at
[D1 limits](https://developers.cloudflare.com/d1/platform/limits/),
[Supabase pausing](https://supabase.com/docs/guides/platform/free-project-pausing) and
[GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

## Before you shut down WordPress

1. **Export existing members.** In your hosting panel, export the whole database with phpMyAdmin. Members are mainly in the `wp_users` and `wp_usermeta` tables (the prefix may differ).
2. **Download `wp-content/uploads/`.** It should include members' payment proofs (look for an `ultimatemember` folder).
3. **Protect your email.** `enquiry@mapcoti.org` appears to be hosted on the same hosting as the website. Cancelling the hosting would likely stop it. Either keep an email plan, or set up Cloudflare Email Routing to forward it to another inbox.
4. Keep paying for the domain name itself.

## Deploy

You need Node.js 22 or newer and a free Cloudflare account. Run these inside this folder.

```bash
npx wrangler login
```

```bash
npx wrangler d1 create mapcoti
```

```bash
npx wrangler d1 create mapcoti-content
```

Copy each `database_id` into its matching place in `wrangler.toml`, then:

```bash
npx wrangler d1 execute mapcoti --remote --file=schema.sql
```

```bash
npx wrangler d1 execute mapcoti-content --remote --file=content.sql
```

```bash
npx wrangler pages project create mapcoti --production-branch main
```

Choose a long, unique admin password (at least 12 characters) when asked:

```bash
npx wrangler pages secret put ADMIN_PASSWORD
```

Then set a different password for the people who write news and manage photos:

```bash
npx wrangler pages secret put EDITOR_PASSWORD
```

```bash
npx wrangler pages deploy
```

Do not use the dashboard's drag-and-drop upload: it skips the `functions/` folder, so the form would not work.

Test on the `pages.dev` address first: submit one application, then check it at `/admin`. When it works, open the project in the Cloudflare dashboard and add `mapcoti.org` under **Custom domains**.

## Managing members

Open `https://mapcoti.org/admin` and sign in with your admin password. You can view each application and receipt, mark it approved or rejected, and download everything as CSV for Excel.

## Managing news and the gallery

Open `https://mapcoti.org/admin/news` or `/admin/gallery` and sign in with the editor or admin password.

- **News:** choose **Add news**, fill in the title, date, optional cover photo and text, then **Publish** or **Save as draft**.
- **Gallery:** choose one or more photos and **Upload**. Add captions or delete photos below.
- The editor password cannot open member records.
- Pictures can be placed as a cover photo or in the gallery, not in the middle of news text.
- Changes appear on the website straight away.

## Signing in

The sign-in page is at `/admin/login`. A sign-in lasts 8 hours, and **Log out** ends it on that device. Changing a password signs out everyone who used it.

## Privacy and security

- The form collects NRIC/passport numbers, religion and race. Add a privacy notice that meets Malaysia's PDPA, and consider whether you need every field.
- Never give editors the admin password, and keep the two passwords different.
- Give the admin password to as few people as possible. Cloudflare Access can add an extra sign-in step in front of `/admin`.
- The sign-in page slows each wrong guess but does not lock anyone out, so use long passwords. A Cloudflare rate limiting rule on `/admin/login` adds more protection.
- Spam protection is a basic hidden-field trap. Add Cloudflare Turnstile if junk applications appear.
- No email notification is sent for new applications; check `/admin` regularly.
