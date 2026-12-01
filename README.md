# NIICS Victory Showcase

Official victory showcase and admin portal for **NIICS — 1st Position Overall (Darul Huda Intercollegiate Program)**, backed by Turso (libSQL) and ready to deploy on Vercel.

## Environment Variables

Configure these server-side environment variables locally in `.env.local` and in **Vercel → Project Settings → Environment Variables**:

```env
TURSO_DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your-turso-auth-token
```

## Deploy to Vercel

This repository includes `vercel.json` and `api/ssr.mjs` pre-configured for Vercel:

1. Push this repository to GitHub (or import it directly in Vercel).
2. In Vercel, keep the root directory as `.` (the repository root). `vercel.json` automatically configures:
   - **Install Command**: `npm install`
   - **Build Command**: `npm run build`
   - **Output Directory**: `apps/niics-victory-showcase/dist/client`
   - **SSR & Server Functions**: `api/ssr.mjs`
3. Add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in **Project Settings → Environment Variables**.
4. Click **Deploy**.

## Local Development

```bash
npm install
npm run dev
```

To verify the production build locally:

```bash
npm run build
npm start
```
