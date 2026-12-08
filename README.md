# The Banks Street Boys — website

A responsive, dependency-free public site with Vercel Node serverless functions and a Supabase-backed inquiry dashboard. Uses authentic supplied photographs, the supplied gold logo, and a verified public YouTube video. The revised brief is the source of truth. No live deployment or repository push has been performed.

## Preview locally

From this directory, run `python3 -m http.server 8000` and open http://localhost:8000. This serves public pages, navigation, photos, event filtering, and the form UI, but not serverless API routes. The form displays an error (not a fake success) in static-only preview. For API testing, use Vercel's local runtime or a preview deployment after configuring the environment.

## Publish to GitHub

This package is intended for the empty repository at https://github.com/jordanmittler/banksstreetboys. Extract the ZIP, open a terminal in the extracted folder, then run:

```sh
git init -b main
git add .
git commit -m 'Build Banks Street Boys website'
git remote add origin https://github.com/jordanmittler/banksstreetboys.git
git push -u origin main
```

Authenticate with your normal GitHub workflow. If the repository is no longer empty, clone it first, create a feature branch, copy files into that clone and review a pull request; do not force-push.

## Configure booking and admin

1. Create a Supabase project. Run `supabase/schema.sql` once in its SQL editor. This enables row-level security and a service-only booking insert RPC with database-backed hourly rate limiting. No anonymous inquiry reads or writes are allowed. Disable public signups in Auth. Create your administrator account manually in Auth → Users, then run `insert into public.admins(user_id) values ('YOUR_AUTH_USER_UUID');` with the actual UUID. Never expose the service-role key.
2. Create a Resend account and verify a sending domain. Configure only the DNS records Resend requests; preserve existing mail MX and TXT records. Use a verified sender for `BOOKING_FROM`.
3. Import the GitHub repository in Vercel, select Other as the framework preset and leave the build command unset (no build required; serve the repository root). Configure the variables from `.env.example` in Vercel project settings for preview and production: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `RESEND_API_KEY`, `BOOKING_FROM`, `RATE_LIMIT_SALT` (generate e.g. `openssl rand -hex 32`). Never commit credentials.
4. Deploy to a preview URL and submit a test inquiry. Confirm that the row appears in Supabase, the team email arrives, and the confirmation email arrives at the test address. Sign in at `/admin.html` and test updating status/notes, searching and CSV export. The dashboard session is kept in memory; reloading signs out locally. If notification status is `failed` or `pending`, contact the client manually; the initial implementation does not retry email automatically. Review Supabase and Vercel logs without exposing private data. Periodically remove old rate-limit buckets (`delete from public.booking_limits where bucket < now() - interval '7 days';`).
5. In Vercel add `banksstreetboys.com` and `www.banksstreetboys.com` in project Domains. Follow the exact DNS instructions shown there; keep the existing host active until the preview is approved. Choose the apex as the canonical host and redirect www. Do not overwrite unrelated DNS/email records. Check HTTPS and both URLs after propagation.

## Content and launch checklist

- Public pages: Home, About, Experiences, Media, Events, Book, Privacy. Media embeds the official Oseh Shalom video after the visitor clicks play. Other videos are available via the official YouTube channel link. The gallery uses authentic images; check photography/publication permissions and captions before launch. Individual headshots and biographies have not been supplied; roster names and known roles are included without invented details.
- `events.json`: dates from the supplied archive (2026 assumed), plus the upcoming Orach Chaim event previously provided. Private events have been omitted. Review dates, cities, registration links and venue naming. Events are currently NYC-time date based; add a timezone-aware system for international dates/times. The upcoming/archive lists automatically update at the day boundary. The organization's hall of fame uses text names only; verify approval before adding logos.
- Update static page text and images in Git; update dates in `events.json`. Booking dashboard manages inquiries, status, prices, expenses, deposit, assignments, notes and CSV export. A full no-code CMS, event editor, media upload, analytics, automated email retries, individual singer profile details and additional embeds are **not implemented** in this first version. They can be added as a second phase after reviewing the design. The privacy policy is a starter draft and should be reviewed against actual practices before publishing.
- Test on mobile/desktop; review accessibility and confirm links. Add approved individual headshots, bios, event links and additional video URLs. Confirm production booking and email delivery before directing visitors to it.

## Revision 3 / live Instagram feed

The supplied organization logos are stored locally in `assets/organizations`. Ramaz retains its previous external logo with a text fallback. The six YouTube URLs are the user-provided links. The two January 2027 private engagements have intentionally public date/title/city listings only, with no names or addresses.

To activate the latest-nine Instagram grid, use a professional (Business or Creator) account and Meta Instagram API with Instagram Login. Authorize your own @banksstreetboys account with `instagram_business_basic` and obtain a valid Instagram User access token (long-lived where available). Add `INSTAGRAM_ACCESS_TOKEN` to the Vercel project environment variables, optionally set `INSTAGRAM_API_VERSION` (default v25.0), then redeploy. Keep the token server-side and refresh it before expiration according to Meta’s instructions. The endpoint caches the public media response for 15 minutes on Vercel; unconfigured or failed feeds display a link to Instagram rather than fake posts. Test with the actual account before launch.

The repository snapshot before this revision did not contain `api/book.js`, `api/config.js`, `admin.js`, `supabase/schema.sql`, `README.md` or `robots.txt`. They are restored from the original package; booking and authentication still need the original environment setup and testing.
