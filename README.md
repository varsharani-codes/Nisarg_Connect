# NisargConnect - Environmental Social Network

NisargConnect is a multilingual environmental social networking platform where users can connect, share, and act on environmental issues. This project has been upgraded from a static frontend mock into a full-stack application backed by **Supabase**.

## Tech Stack
- **Frontend**: React + Vite + TailwindCSS
- **Backend & Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage
- **Internationalization**: react-i18next

## Supabase Setup (Backend configuration)

To connect the application to your database, you must configure Supabase.

### 1. Create a Supabase Project
1. Go to [Supabase](https://supabase.com/) and create a new project.
2. Go to **Project Settings > API** to find your `Project URL` and `anon public` key.

### 2. Environment Variables
1. Rename the `.env.example` file in the root directory to `.env.local` (or just `.env`).
2. Add your keys:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

### 3. Database Schema & Migration
1. Open the Supabase Dashboard and go to the **SQL Editor**.
2. Copy the entire contents of the `supabase/schema.sql` file provided in this repository.
3. Paste and run it in the SQL Editor. 
*This script will create all necessary tables (Profiles, Posts, Likes, Comments, Issues, Campaigns, EcoActions, etc.) and configure **Row Level Security (RLS)** to protect user data.*

### 4. Authentication Provider Setup
1. In the Supabase Dashboard, go to **Authentication > Providers**.
2. Email authentication is enabled by default. You can configure additional providers (Google, GitHub) here if desired.
3. Ensure "Enable Email Confirmations" is toggled based on your preference (turn off for easier local development).

### 5. Storage Bucket Setup
The `schema.sql` script automatically creates an `images` bucket and sets public access policies.
If you prefer doing it manually:
1. Go to **Storage**.
2. Create a new bucket named `images` and make it public.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

## Deployment (Vercel)

This project is optimized for deployment on Vercel.

1. Create a Vercel account and link your GitHub repository.
2. When importing the project, go to **Environment Variables** in the Vercel setup screen.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with your production keys.
4. Click **Deploy**.

## Features Requiring Additional Configuration
- **Social Auth (Optional)**: If you want Google login, you must configure Google Cloud Console OAuth credentials and add them to Supabase.
- **Email SMTP**: Supabase provides a default email limit. For production, configure a custom SMTP server (like Resend or SendGrid) in Supabase Auth settings for password resets and verification emails.
- **Location Services**: The issue reporter requires browser Geolocation permissions. Ensure your production deployment is served over HTTPS, otherwise Geolocation APIs will be blocked by browsers.
- **Multilingual Support**: The translation system is initialized. To fully support all 27 languages, populate the missing JSON keys in `src/i18n/locales/`.

## Transition Plan (Static to Dynamic)
Currently, the application contains a mixture of static `mockData.js` and real API calls. To fully transition to the real database:
1. Complete the Supabase setup above.
2. Create a Supabase `AuthContext` to replace static `user` data.
3. Migrate `AppContext` methods (e.g., `createPost`, `likePost`) to run async Supabase operations.
