# Deployment guide (Vercel frontend + Express API)

This is a two-service application. Deploy the Next.js frontend to Vercel and deploy
the Express/Mongoose API as a persistent Node web service (for example Render or
Railway). Do **not** point Vercel at the repository root and expect it to run the
existing `backend/server.js` as a long-running server.

## Before deployment

1. Rotate any MongoDB, Cloudinary, SMTP, or JWT credentials that were ever pasted
   into chat, screenshots, tickets, or source control. Generate a new JWT secret
   with at least 32 random characters. Never commit `.env` files.
2. Confirm MongoDB Atlas has a recent backup and allow network access only from the
   selected API host (or use the provider's private networking option).
3. Confirm the Cloudinary account and MongoDB Atlas plans/quotas support the demo
   traffic and imported media volume.

## Deploy the API

Create a Node web service from the Git repository with:

- Root directory: `backend`
- Build/install: `npm install`
- Start command: `npm start`
- Health check path: `/api/health`

Set these secrets/environment values in the host dashboard, not in Git:

- `MONGODB_URI` — Atlas connection string for `millennium_blog`
- `JWT_SECRET` — strong random value, 32+ characters
- `CLIENT_URL` — exact Vercel origin(s), comma-separated if needed (production and
  any preview origins that must call the API)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (or a
  `CLOUDINARY_URL`); use an active key/secret pair
- `SMTP_ENCRYPTION_KEY` — optional dedicated 32+ character key for saved SMTP
  credentials; if omitted, the backend derives encryption from `JWT_SECRET`
- `NODE_ENV=production`

The API host supplies `PORT`; the server honors it. After deploy, verify
`https://<api-host>/api/health` returns status `ok` and `database: connected`.

> Free Node hosting often sleeps when idle, so the first API request may be slow.
> Check the provider's current free-tier availability/limits before relying on it
> for a live client demo.

## Deploy the frontend to Vercel

1. Import the repository into Vercel.
2. Set **Root Directory** to `frontend` and framework to Next.js.
3. Set `NEXT_PUBLIC_API_URL=https://<api-host>/api` in Vercel's Environment
   Variables for the environments you will use. This variable is embedded during
   the build, so redeploy after changing it.
4. Deploy, then add the final Vercel origin to the API's `CLIENT_URL` allowlist and
   redeploy/restart the API.

Because `NEXT_PUBLIC_API_URL` is public by design, it must contain only the API
base URL—never credentials or tokens.

## Final smoke test

- Public: `/`, `/stock-list`, `/spare-parts`, `/category/categories/one-color`, and
  a `/blog/<slug>` page.
- Admin: login, edit/save a post, and open the Media Library. Test an upload and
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