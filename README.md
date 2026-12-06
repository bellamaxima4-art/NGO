# Timi Precious Foundation Hub

Independent Vite + React application hosted on Vercel, using Supabase for authentication, PostgreSQL data, and private beneficiary-photo storage.

## Services
- **Frontend:** Vite / React
- **Hosting and API:** Vercel
- **Authentication, database and storage:** Supabase
- **Data protection:** PostgreSQL Row Level Security and role-aware server API

## Local development
1. Install Node.js 22 or later.
2. Run `npm install`.
3. Configure `.env.local` with:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
4. Run `npm run dev`.

The publishable/anon key is safe for browser use only because all exposed tables and the photo bucket are protected by RLS. Never put a Supabase service-role or secret key in frontend code.

## First workspace setup
Create the first account through the app's Register screen, verify the email if confirmation is enabled, and sign in. On the access-pending screen, enter the one-time owner setup code supplied by the workspace administrator/deployment operator. This code can be used only once. After the first owner is created, all other accounts must be invited by an owner or administrator.

## Current migration notes
- The original AppDeploy app remains separate and has not been deleted.
- The Supabase schema starts empty; beneficiary and distribution records have not yet been imported from the AppDeploy database.
- Email report delivery needs a transactional email provider and API key before it can be enabled.
- Existing dashboard, beneficiary, distribution, needs assessment, team, approval, filtering, CSV/PDF and report views are retained in the React frontend.
