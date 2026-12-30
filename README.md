# AmbiLights Website

Premium, animated, Apple-style product website for **AmbiLights Ambient Monitor Light** with **UPI QR payment**, **private screenshot upload**, and a **secure Supabase admin panel (`/admin`)**.

Built with Next.js (App Router, static export), TypeScript, Tailwind CSS, Framer Motion, GSAP ScrollTrigger, Lenis, and Supabase.

## Key Files

- `src/lib/config.ts` — Single config for prices, phone numbers, WhatsApp, QR path, and future payment gateway mode
- `src/lib/supabase.ts` — Supabase client helper (reads env vars, never hardcodes credentials)
- `supabase/schema.sql` — Complete SQL setup: `admins`, `orders`, server-side pricing RPC `create_order()`, spam/rate-limit checks, RLS policies, and private `payment-screenshots` storage bucket
- `public/images/upi-qr.png` — Your exact UPI QR image (copied untouched)
- `src/components/OrderFlow.tsx` — Multi-step order & payment flow (`Size` → `Details` → `Review` → `Pay`)
- `src/app/admin/page.tsx` + `src/components/AdminDashboard.tsx` — Secure spreadsheet-style admin panel
- `.env.local.example` — Environment variables template

## Step-by-Step Supabase Setup

### 1. Create a Supabase project
1. Go to [supabase.com](https://supabase.com), sign in, and click **New Project**.
2. Choose a region close to India (e.g. **Mumbai / ap-south-1**) and wait for it to finish provisioning.

### 2. Run the SQL schema
1. Open **SQL Editor → New query**.
2. Copy and paste the entire contents of `supabase/schema.sql`.
3. Click **Run**. This creates:
   - `public.admins` & `public.is_admin()`
   - `public.orders` with strict Row Level Security (visitors cannot read, update, or delete orders)
   - `public.create_order(...)` RPC (calculates prices strictly on the server, validates inputs, checks honeypot, and limits repeat spam submissions)
   - Private storage bucket `payment-screenshots` (5 MB limit, JPG/PNG/WEBP only, visitors can only upload into `orders/`, only admin can view/delete)

### 3. Create your Admin Account & Disable Public Sign-Ups
1. Go to **Authentication → Users → Add user → Create new user**.
2. Enter your admin email (used as Admin ID) and a strong password, and turn **Auto Confirm User** ON.
3. Copy the newly created user's **UUID** from the Users list.
4. Go back to **SQL Editor** and run:
   ```sql
   insert into public.admins (user_id) values ('PASTE-YOUR-ADMIN-USER-UUID-HERE');
   ```
5. Disable public sign-ups:
   - Go to **Authentication → Providers → Email** (or **Authentication → Settings**).
   - Turn **OFF** `Enable Sign Ups` / `Allow new users to sign up` and save.

### 4. Configure Environment Variables
1. Copy `.env.local.example` to `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```
2. In Supabase Dashboard → **Project Settings → API**, copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

> Never commit `.env.local` or put your `service_role` key in frontend code.

## Run Locally

```bash
npm install
npm run dev
```

- Website: `http://localhost:3000`
- Order & Payment flow: `http://localhost:3000/order`
- Admin Panel: `http://localhost:3000/admin`

## Build & Deploy for Free

```bash
npm run build
```

This exports a static site into `out/`. Set the same two environment variables (`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`) in your host dashboard before deploying:

- **Cloudflare Pages**: Build command `npm run build`, output directory `out`.
- **Netlify**: Build command `npm run build`, publish directory `out`.
- **Vercel**: Import the repo, add env vars, and click **Deploy**.
