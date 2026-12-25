# Deployment guide (Vercel multi-service project)

This is a two-service Vercel project configured by the repository-root
`vercel.json`. The frontend service is public on all non-API paths, and the backend
service is public under `/api/*`. Vercel also binds the backend's internal URL into
the frontend service as `BACKEND_URL` for server-side API requests.

## Before deployment

1. Rotate any MongoDB, Cloudinary, SMTP, or JWT credentials that were ever pasted
   into chat, screenshots, tickets, or source control. Generate a new JWT secret
   with at least 32 random characters. Never commit `.env` files.
2. Confirm MongoDB Atlas has a recent backup and allow network access only from the
   selected API host (or use the provider's private networking option).
3. Confirm the Cloudinary account and MongoDB Atlas plans/quotas support the demo
   traffic and imported media volume.

## Deploy on Vercel

Import the repository root as one Vercel project so Vercel detects both services
from `vercel.json`. Do not set the project root to `backend` or `frontend`. The
service binding `BACKEND_URL` is injected by Vercel; do not create a dashboard
environment variable with that name.

Set these environment values for the Vercel project, especially for both services
where applicable, in the Vercel dashboard (never commit `.env` files):

- `MONGODB_URI` — Atlas connection string for `millennium_blog`
- `JWT_SECRET` — strong random value, 32+ characters
- `CLIENT_URL` — exact Vercel origin(s), comma-separated if needed (production and
  any preview origins that must call the API). Same-origin browser API calls
  usually need no CORS allowance, but set this for other allowed clients.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (or a
  `CLOUDINARY_URL`); use an active key/secret pair
- `SMTP_ENCRYPTION_KEY` — optional dedicated 32+ character key for saved SMTP
  credentials; if omitted, the backend derives encryption from `JWT_SECRET`
- `NODE_ENV=production`

Browser requests use same-origin `/api`; server-side Next.js requests use the
runtime `BACKEND_URL` service binding. For local development, the API helper falls
back to `NEXT_PUBLIC_API_URL` or `http://localhost:5001/api`.

After deploy, verify `https://<your-domain>/api/health` returns status `ok` and
`database: connected`.

Do not set `NEXT_PUBLIC_API_URL` in Vercel unless you intentionally want browser
requests to use a different public API origin; it is public and must never contain
credentials or tokens.

## Final smoke test

- Public: `/`, `/about`, `/stock-list`, `/spare-parts`, `/contact`, `/sell`,
  category archive pages such as `/categories/one-color`, and equipment pages
  such as `/equipment/<slug>`.
- Admin: login, edit/save a equipment, and open the Media Library. Test an upload and
  deletion only with a disposable image.
- Forms: submit test Contact/Sell entries and verify Admin → All Forms.
- Confirm browser CORS errors are absent, the admin login is not prefilled with a
  default password, and secrets are absent from the deployment build/logs.
- Enable provider monitoring and schedule a MongoDB backup/restore rehearsal.

## Plan/licensing note

Vercel's free Hobby plan is intended for personal, non-commercial use. This site is
for a business/client; check Vercel's current terms and choose an eligible plan for
commercial production use. A free tier may be suitable only for a permitted
non-commercial preview/demo.