# ₹1 A Day — Cloud Savings Tracker

This is a ready-to-deploy Vite + Supabase web app. Unlike the earlier standalone HTML file, this version stores payment records in Supabase and reads them after login, so the same account sees the same entries on any device.

## Before you start

You need:
- A Supabase account: https://supabase.com
- A Vercel account: https://vercel.com
- A GitHub account: https://github.com

The free tiers are suitable to get started, subject to each provider's current limits and terms.

## 1. Create the Supabase database

1. Create a Supabase project.
2. Open **SQL Editor** in the Supabase dashboard.
3. Open `supabase/schema.sql` from this project, copy all its contents, paste into SQL Editor, and click **Run**.
4. In **Project Settings → API** (or **API Keys**, depending on dashboard version), copy:
   - Project URL
   - Publishable key (or legacy `anon` public key)
5. Never use or expose the `service_role` / secret key in this frontend.

The SQL creates a private-per-user table with row-level security. Each account can only read and change its own records.

## 2. Configure and test locally (optional)

1. Install Node.js LTS: https://nodejs.org
2. In this project folder, copy `.env.example` to `.env.local`.
3. Fill in your Supabase Project URL and publishable/anon key.
4. Open a terminal in this folder and run:

```bash
npm install
npm run dev
```

5. Open the local URL printed by Vite.

## 3. Publish the project to GitHub

1. Create a new **private** GitHub repository.
2. Upload the files and folders from this project (do not upload `node_modules` or `.env.local`).
3. Commit the files.

## 4. Deploy on Vercel

1. In Vercel, choose **Add New → Project** and import your GitHub repository.
2. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
3. Add these Environment Variables in Vercel:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase publishable/anon key
4. Deploy. Vercel will give you a website URL.

## 5. Configure Supabase Auth

1. In Supabase, open **Authentication → URL Configuration**.
2. Set **Site URL** to your Vercel website URL.
3. Add the Vercel website URL to **Redirect URLs**.
4. For simpler first-time setup, you can turn off email confirmation under **Authentication → Providers → Email** while testing. If you keep confirmation enabled, confirm the signup email before signing in.

## 6. Use it on all devices

Open the same Vercel URL on your laptop and phone. Create one account, then sign in with that same email/password on each device. Entries sync through Supabase. Do not create separate accounts for each device.

## Import entries from the previous tracker

If the old HTML tracker still has your entries in the same browser:
1. Open the old tracker on the original device/browser where you entered payments.
2. Use its **Backup data** button to download `rupee-savings-backup.json`.
3. Sign in to this cloud app.
4. Click **Import old backup** and select that JSON file.
5. The imported paid days are saved to your cloud account and become available on every device.

If you do not have the old browser data or backup, those old entries cannot be recovered from the cloud automatically. You can mark the correct days again in the cloud app.

## Challenge calculation

This package uses 26 December 2026 as Day 1 and 31 December 2027 as the final day: 371 days total. Amount on Day N is ₹N. The correct total target is **₹69,006** (371 × 372 ÷ 2).

## Security notes

- The Supabase public/publishable key is designed to be used in a browser when Row Level Security is enabled.
- Never add a Supabase service-role or secret key to `.env`, Vercel frontend variables, GitHub, or this app.
- Use a strong, unique password.
- This app records your manual savings entries; it does not move money or connect to your bank.
