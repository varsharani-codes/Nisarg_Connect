# NisargConnect - Environmental Social Network & Planetary Action Hub

[![React 19](https://img.shields.io/badge/React-19.2.8-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite-8.3.0-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4.3.3-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Tests Passing](https://img.shields.io/badge/Tests-215%20Passing-brightgreen?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

NisargConnect is a modern, multilingual environmental social networking and planetary telemetry platform. It connects eco-conscious citizens, activists, researchers, and local communities to share verified environmental actions, track live air quality and climate metrics, organize sustainability campaigns, and inspire real-world ecological change.

---

## 🌟 Key Features

### 🌿 Community Feed & Stories
- **Rich Post Creation**: Publish text and photographic evidence of community eco-actions with double-tap likes, bookmarks, and instant sharing.
- **24-Hour Stories**: Share fleeting environmental moments and local updates with interactive story carousel rings and active viewer modals.
- **Hashtags & Mentions**: Full support for English and Marathi/Devanagari hashtags, plus `@username` tagging.

### 💬 Deep Discussions & Nested Replies
- **One-Level Comment Replies**: Organized parent-child discussions allowing users to reply directly to community feedback.
- **Reactive Counts & Integrity**: Optimistic comment increments, atomic counters, and cascading cleanup when posts or comments are deleted.

### 🔔 Real-Time Notification System
- **Event-Driven Database Triggers**: Automated PostgreSQL trigger functions capture likes, follows, top-level comments, nested replies, and `@mentions`.
- **Security & Authorization**: Row Level Security (RLS) ensures users only access their own notifications. Direct user inserts are prohibited, with mentions securely dispatched via `create_mention_notifications()` RPC.
- **Unread Counter & Instant Badging**: Dynamic notification bell badge with live mark-as-read and mark-all-read states.

### 🎬 EcoVibes Short Video Reels
- **Fullscreen Environmental Discovery**: Immersive vertical reel playback with smooth scrolling, sound toggle, double-tap like animations, and in-reel comment overlays.
- **Category Filtering**: Explore 8 focused green topics including Tree Plantation, River Cleanups, Wildlife Conservation, Solar Energy, and Zero Waste.

### 🌍 Nisarg Pulse (Planetary Telemetry & Sensor Fusion)
- **Live Air Quality & Weather**: High-resolution atmospheric telemetry powered by Open-Meteo & Copernicus CAMS (PM2.5, PM10, CO, NO₂, SO₂, O₃, US EPA AQI, and European CAQI).
- **Localized Presets**: Instant geospatial switching across Pune, Pimpri-Chinchwad, and worldwide locations with GPS auto-detection.
- **Historical 72-Hour Trends**: Multi-pollutant timeline graphs and automated environmental missions generated from real-time telemetry.

### 🏆 Challenges & Sustainability Campaigns
- **Goal-Oriented Action**: Join community-led green challenges with live progress tracking and target milestones.
- **Campaign Organizing**: Launch and participate in local environmental drives with real-time member counters.

### 🌐 27-Language Multilingual Engine
- Native localized UI covering 27 languages including **English, Marathi, Hindi, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Spanish, French, German, Russian, Japanese**, and more via `react-i18next`.

---

## 🛠️ Architecture & Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Framework** | [React 19](https://react.dev/) + [Vite 8](https://vite.dev/) (Rolldown bundler) |
| **Styling & Design** | [Tailwind CSS v4](https://tailwindcss.com/) with `@theme` token system and custom Ivory & Eco-Forest palettes |
| **Routing** | [React Router v7](https://reactrouter.com/) with SPA deep linking and route rewrites |
| **Backend & Database** | [Supabase](https://supabase.com/) (Managed PostgreSQL 15+ with Row Level Security) |
| **Authentication** | Supabase Auth (Email/Password, OAuth session management, persistent auth state) |
| **Storage** | Supabase Storage (`images` bucket with verified MIME-type validation) |
| **Visualization & Icons** | [Recharts](https://recharts.org/) for atmospheric trend curves & [Lucide React](https://lucide.dev/) for iconography |
| **Testing** | Native Node.js Test Runner (`node --test`), 215 automated unit and security tests |
| **Hosting & CI/CD** | Production-ready for [Render.com](https://render.com/) (Static Site via Blueprint) and [Vercel](https://vercel.com/) |

---

## 📁 Repository Structure

```text
NisargConnect/
├── .vscode/                   # VS Code configuration (CSS linter settings for Tailwind v4)
├── public/                    # Static assets & edge redirect configuration
│   ├── videos/                # Local EcoVibes environmental reels
│   └── _redirects             # SPA edge routing fallback (/* -> /index.html 200)
├── src/
│   ├── assets/                # Logos, SVGs, and brand banners
│   ├── components/            # Modular React components
│   │   ├── auth/              # Login, Register, ProtectedRoute
│   │   ├── campaigns/         # Campaign cards and creation modals
│   │   ├── challenges/        # Challenge trackers and cards
│   │   ├── feed/              # Posts, comments, likes, create post
│   │   ├── layout/            # Navbar with notification badge, Footer, Drawer
│   │   ├── pulse/             # Nisarg Pulse weather, AQI widgets, maps, trends
│   │   ├── reels/             # EcoVibes vertical video cards & controls
│   │   ├── stories/           # 24h stories carousel and viewer
│   │   └── ui/                # Shared buttons, dialogs, badges
│   ├── config/                # Eco-actions scoring and application configs
│   ├── context/               # Global state (AppContext, AuthContext)
│   ├── data/                  # Seed datasets and location registries
│   ├── i18n/                  # 27 internationalization locales
│   ├── lib/                   # Supabase client initializer
│   ├── pages/                 # Route pages (Home, Pulse, EcoVibes, Notifications, etc.)
│   ├── services/              # Notification and telemetry API service layers
│   └── utils/                 # Time formatting, tailwind class merger (cn), validation
├── supabase/                  # Database architecture & migrations
│   ├── schema.sql             # Baseline database schema with RLS
│   ├── migrations/            # Ordered, idempotent PostgreSQL migrations
│   │   ├── 20261103120000_stage2_secure_eco_actions.sql
│   │   ├── 20261104230000_one_level_comment_replies.sql
│   │   ├── 20261105000000_challenges_and_campaigns.sql
│   │   └── 20261105010000_notifications_system.sql
│   └── 09_VERIFY_NOTIFICATIONS_AFTER_MIGRATION.sql # Read-only migration scorecard
├── test/                      # 215 automated test suites
├── render.yaml                # Render Blueprint declarative infrastructure-as-code
├── vercel.json                # Vercel SPA routing rewrites configuration
├── vite.config.js             # Vite build configuration
└── package.json               # Scripts, dependencies, and engines
```

---

## ⚙️ Environment Variables

Create a `.env.local` file in the project root (or configure these in your hosting provider's dashboard):

| Variable | Required | Description |
| :--- | :---: | :--- |
| `VITE_SUPABASE_URL` | **Yes** | Your Supabase Project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | **Yes** | Your Supabase anonymous / public publishable API key |
| `VITE_OPENAQ_API_KEY` | *No* | OpenAQ v3 key for secondary ground sensors (defaults to Open-Meteo if omitted) |

> [!CAUTION]
> **Never** expose or commit `SUPABASE_SERVICE_ROLE_KEY` to client-side code or Git. All `VITE_*` variables are embedded into public JavaScript bundles during build.

---

## 🚀 Getting Started Locally

### Prerequisites
- **Node.js**: `v20.19.0` or `>=22.12.0` (LTS recommended)
- **npm**: `v10.0.0` or higher

### Installation & Run

1. **Clone the repository:**
   ```bash
   git clone https://github.com/VarsharaniPatil0922/Nisarg_Connect.git
   cd Nisarg_Connect
   ```

2. **Install dependencies:**
   ```bash
   npm ci --include=optional
   ```

3. **Configure environment:**
   ```bash
   cp .env.example .env.local
   # Populate VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
   ```

4. **Start development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/` in your browser.

5. **Run tests & quality checks:**
   ```bash
   npm test        # Runs 215 automated test suites
   npm run lint    # Runs oxlint linter
   npm run build   # Verifies production Vite bundle
   ```

---

## 🗄️ Database Setup & Migrations

If deploying to a fresh Supabase database, execute the SQL migration files in the `supabase/` folder in this exact sequence:

1. **`supabase/schema.sql`**  
   Initializes baseline tables: `profiles`, `posts`, `likes`, `comments`, `issues`, `images` storage bucket, and core Row Level Security.
2. **`supabase/migrations/20261103120000_stage2_secure_eco_actions.sql`**  
   Implements secured eco-actions and isolated profile points calculations.
3. **`supabase/migrations/20261104230000_one_level_comment_replies.sql`**  
   Adds `parent_id` foreign key for one-level hierarchical replies with cascading deletion.
4. **`supabase/migrations/20261105000000_challenges_and_campaigns.sql`**  
   Sets up challenge goals, campaign management, and user participation tracking.
5. **`supabase/migrations/20261105010000_notifications_system.sql`**  
   Configures the enterprise notification pipeline with automatic event triggers and `@mentions` RPC.
6. **Verification (Read-Only)**:  
   Run `supabase/09_VERIFY_NOTIFICATIONS_AFTER_MIGRATION.sql` in the Supabase SQL Editor to confirm that all 5 triggers, function permissions, and RLS policies pass the readiness scorecard.

---

## 🌐 Production Deployment

### Option 1: Render.com (Recommended)
This repository is configured with a declarative Infrastructure-as-Code Blueprint ([`render.yaml`](render.yaml)):
1. Navigate to **[Render Dashboard](https://dashboard.render.com/)** &rarr; **New +** &rarr; **Blueprint**.
2. Connect `VarsharaniPatil0922/Nisarg_Connect`.
3. Render automatically provisions a **Static Site** with:
   - Build Command: `npm ci --include=optional && npm run build`
   - Publish Path: `./dist`
   - Node Version: `22.14.0`
   - SPA Rewrite Rule: `/*` &rarr; `/index.html`
4. Add your production environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
5. Click **Apply**.

### Option 2: Vercel
Configured with [`vercel.json`](vercel.json) for automatic SPA routing:
1. Import repository at **[Vercel New Project](https://vercel.com/new)**.
2. Framework Preset: **Vite**.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Click **Deploy**.

> [!IMPORTANT]
> **Supabase Auth Redirect Configuration**: In your **Supabase Dashboard** &rarr; **Authentication** &rarr; **URL Configuration**, add your deployed production URL (e.g. `https://<your-app>.onrender.com/**`) under **Redirect URLs** so email confirmation and password reset links return to the live app.

---

## 🧪 Testing Overview

The test suite validates the platform across multiple layers without external mock dependencies:
- **State Management & RLS**: Unit tests for optimistic updates, atomic counters, and permission guards.
- **Pulse Telemetry**: US EPA AQI interpolation calculations, 72-hour alignment, and sensor fallback parsing.
- **EcoVibes & Stories**: Video playback state synchronization, category filtering, and 24-hour expiration arithmetic.
- **Notification Pipeline**: Validation of trigger signatures, deduplication logic, and security definer isolation.

Execute the full suite locally anytime:
```bash
npm test
```
Result: **215 / 215 tests pass (0 failures, 0 regressions)**.

---

## 📄 License
This project is open-source under the [MIT License](LICENSE).
