# Sarkar Super Market — Web App & Admin Console (React + Vite)

Mobile-friendly Grocery Web App for **100% Packed & Sealed Groceries** (no loose vegetables), with a completely separate Admin Dashboard at `/admin`.

## Run Locally
```bash
npm install
npm run dev
```
- **Customer Storefront**: `http://localhost:5173/`
- **Admin Login & Dashboard**: `http://localhost:5173/admin` (redirects unauthorized users to `/admin/login`)

## Authorized Admin Credentials
- **Owner ID**: `owner@sarkarsupermarket.in` (or `owner` / `admin`) | **Password**: `Sarkar@2026`
- **Staff ID**: `staff@sarkarsupermarket.in` (or `staff`) | **Password**: `Staff@2026`

Passwords and additional staff accounts can be updated inside `/admin/settings`.

## Supabase Integration (Optional)
Copy `.env.example` to `.env`, add your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and run `supabase/schema.sql` in your Supabase SQL editor. Without `.env`, all store settings, products, categories, inventory movements, customers, and orders persist locally in `localStorage`.
