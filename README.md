# NisargConnect - Environmental Social Network & Planetary Action Hub

> **Empowering communities to connect, track environmental telemetry, and drive grassroots ecological change.**

[![Developer: Varsharani Patil](https://img.shields.io/badge/Developer-Varsharani_Patil-206d40.svg?style=flat-square&logo=github)](https://github.com/VarsharaniPatil0922)
[![Project Status: Completed & Deployed](https://img.shields.io/badge/Status-Completed_%26_Deployed-success.svg?style=flat-square)](https://nisarg-connect.vercel.app/)
[![React 19](https://img.shields.io/badge/React-19.2.8-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite-8.3.0-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4.3.3-38B2AC?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_15+-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Test Suite](https://img.shields.io/badge/Tests-215_Passed-brightgreen?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)

NisargConnect is a full-stack, multilingual environmental social networking platform that combines community social engagement with real-time planetary telemetry, interactive sustainability challenges, and short-form environmental video discovery.

---

## 📑 Table of Contents

1. [Project Header](#1-project-header)
2. [Live Deployments](#2-live-deployments)
3. [About the Project](#3-about-the-project)
4. [Project Screenshots](#4-project-screenshots)
5. [Key Features](#5-key-features)
6. [What Makes NisargConnect Unique?](#6-what-makes-nisargconnect-unique)
7. [System Architecture](#7-system-architecture)
8. [Application User Flow](#8-application-user-flow)
9. [Database Architecture](#9-database-architecture)
10. [Technology Stack](#10-technology-stack)
11. [Project Folder Structure](#11-project-folder-structure)
12. [Getting Started](#12-getting-started)
13. [Environment Variables](#13-environment-variables)
14. [Deployment Guide](#14-deployment-guide)
15. [Testing and Quality Assurance](#15-testing-and-quality-assurance)
16. [Security](#16-security)
17. [Troubleshooting](#17-troubleshooting)
18. [Future Scope](#18-future-scope)
19. [Individual Developer & Project Ownership](#19-individual-developer--project-ownership)
20. [License & Acknowledgements](#20-license--acknowledgements)

---

## 1. Project Header

- **Project Name:** NisargConnect
- **Tagline:** Connect, Track Environmental Telemetry, and Drive Community Action.
- **Short Description:** A modern environmental social networking platform built with React 19, Vite 8, Tailwind CSS v4, and Supabase. NisargConnect unites citizens, activists, and communities through interactive social feeds, 24-hour community stories, real-time air quality telemetry (Nisarg Pulse), vertical video reels (EcoVibes), sustainability challenges, and a 27-language localized interface.
- **GitHub Repository:** [https://github.com/VarsharaniPatil0922/Nisarg_Connect](https://github.com/VarsharaniPatil0922/Nisarg_Connect)
- **Primary Live Deployment:** [https://nisarg-connect.vercel.app/](https://nisarg-connect.vercel.app/)

---

## 2. Live Deployments

The application is deployed and accessible across two independent production cloud infrastructures:

| Deployment Type | Platform | Live URL | Status | Routing Configuration |
| :--- | :--- | :--- | :---: | :--- |
| **Primary Production** | **Vercel** | [https://nisarg-connect.vercel.app/](https://nisarg-connect.vercel.app/) | ![Active](https://img.shields.io/badge/Status-Online-success?style=flat-square) | Edge SPA Rewrites via `vercel.json` |
| **Secondary Production** | **Render.com** | [https://nisargconnect.onrender.com](https://nisargconnect.onrender.com) | ![Active](https://img.shields.io/badge/Status-Online-success?style=flat-square) | Global Edge CDN via `render.yaml` & `public/_redirects` |

---

## 3. About the Project

### What is NisargConnect?
NisargConnect (*Nisarg* meaning "Nature" in Sanskrit and Marathi) is a web application designed to bridge the gap between environmental awareness and tangible community action. It provides an intuitive social media interface alongside real-time planetary data, turning passive consumers of climate news into active participants in ecological conservation.

### Why was it developed?
Traditional social media networks are optimized for generic engagement rather than purpose-driven ecological activism. Conversely, existing environmental telemetry tools and government air quality portals are data-heavy, technical, and isolated from community discussions. NisargConnect was conceptualized and built to merge these two worlds into a unified, user-friendly hub.

### What problem does it address?
1. **Dispersed Environmental Efforts:** Local conservation efforts (such as tree plantation drives, beach cleanups, and waste audits) frequently struggle with visibility and participant coordination.
2. **Abstract Climate Data:** Scientific air quality and weather telemetry (PM2.5, PM10, AQI) are often presented without actionable localized context or community-level response mechanisms.
3. **Language Barriers in Climate Awareness:** Environmental literature and tools are disproportionately English-first, alienating regional communities across India and globally who are most vulnerable to environmental degradation.

### Who can use it?
- **Eco-Conscious Citizens:** To share everyday sustainable habits, record eco-actions, and earn eco-points.
- **Grassroots Activists & NGOs:** To organize, coordinate, and recruit participants for cleanup drives and tree-planting campaigns.
- **Students & Researchers:** To monitor 72-hour air quality trends, regional pollutant breakdowns, and climate metrics.
- **General Public:** To discover short-form educational videos, join local green challenges, and participate in discussions in their native language.

### Objectives
- Foster localized, verifiable community environmental action.
- Provide open, transparent access to atmospheric telemetry and sensor data without requiring API keys or payment.
- Promote environmental literacy through short-form video discovery and accessible community challenges.

---

## 4. Project Screenshots

### Actual Repository Visual Assets
The branding and hero graphics are sourced directly from actual project assets:

| Asset | Preview | Description |
| :--- | :---: | :--- |
| **Platform Hero Graphic** | ![NisargConnect Hero Graphic](src/assets/hero.png) | High-resolution nature-inspired banner representing the NisargConnect environmental ecosystem (`src/assets/hero.png`). |

---

### Application Views Checklist

The following table outlines the key functional views of NisargConnect and the recommended screenshots to capture from the live deployments:

| View Name | Route | Key Visual Elements |
| :--- | :--- | :--- |
| **Community Feed & Stories** | `/` or `/feed` | Dynamic post cards, 24-hour circular story rings, verified eco-action badges, like counters, and comment triggers. |
| **Nisarg Pulse Telemetry** | `/pulse` | Real-time US EPA AQI dial, atmospheric pollutant cards (PM2.5, PM10, CO, NO₂, SO₂, O₃), 72-hour trend charts, and community missions. |
| **EcoVibes Video Reels** | `/ecovibes` | Fullscreen vertical reels with custom playback controls, sound toggle, 8 environmental category pills, and quick comments. |
| **Notification Center** | `/notifications` | Categorized notification feed (likes, comments, replies, mentions) with unread pill indicators and filter tabs. |
| **Challenges & Campaigns** | `/challenges`, `/campaigns` | Interactive challenge progress bars, target counters, campaign member rosters, and participation action buttons. |
| **User Profile & Impact** | `/profile` | Eco-points tally, community rank badge, verified eco-action history, and personal bookmarked posts. |

---

## 5. Key Features

```mermaid
flowchart TD
    NC["🌿 NisargConnect Ecosystem"]
    
    NC --> F1["💬 Community & Social Interaction"]
    NC --> F2["🌍 Environmental Telemetry (Pulse)"]
    NC --> F3["🎬 Video Discovery (EcoVibes)"]
    NC --> F4["🏆 Sustainability Challenges"]
    NC --> F5["🔔 Notification Engine"]
    NC --> F6["🌐 Multilingual Engine (27 Languages)"]
    
    F1 --> F1a["Posts, Stories, Comments, Nested Replies"]
    F2 --> F2a["Open-Meteo & Copernicus CAMS Telemetry"]
    F3 --> F3a["Vertical Video Reels & Category Filters"]
    F4 --> F4a["Milestone Progress & Campaign Organizing"]
    F5 --> F5a["PostgreSQL Event Triggers & Mention RPCs"]
    F6 --> F6a["English, Marathi, Hindi & 24 Global Languages"]
```

### 1. Community & Social Interaction
- **Multimedia Post Feed:** Publish text updates and photographs of environmental activities.
- **24-Hour Community Stories:** Ephemeral status updates with automated 24-hour expiration arithmetic, interactive story viewer modals, and unread ring highlights.
- **Nested Comment Replies:** One-level hierarchical replies (`parent_id`) allowing direct responses within comment threads.
- **Interactive Social Feedback:** Instant optimistic double-tap likes, post bookmarking, and native share link generation.
- **Tagging & Hashtags:** Detection and parsing of English and Devanagari (Marathi/Hindi) hashtags alongside `@username` mentions.

### 2. Environmental Awareness (Nisarg Pulse)
- **Atmospheric Sensor Fusion:** Live telemetry integrating Open-Meteo and Copernicus CAMS (PM2.5, PM10, CO, NO₂, SO₂, O₃, temperature, humidity, and wind).
- **Dual AQI Standards:** Computes both US EPA Air Quality Index (0–500 scale) and European CAQI bands with dominant pollutant identification.
- **72-Hour Historical Trend Graphs:** Visual time-series charts powered by Recharts comparing atmospheric pollutants against historical weather data.
- **Geospatial Switching & Auto-Detection:** One-click presets across Pune, Pimpri-Chinchwad, and global cities, plus browser Geolocation reverse-geocoding via BigDataCloud.
- **Automated Pulse Missions:** Telemetry-driven actionable missions generated when local pollutant levels exceed safety thresholds.

### 3. Video & Educational Content (EcoVibes)
- **Vertical Short-Form Video Feed:** Fullscreen responsive video player tailored for mobile and desktop screens.
- **Category-Based Filtering:** 8 environmental focus areas: *Tree Plantation, Ocean Conservation, Wildlife, Clean Energy, Zero Waste, Water Stewardship, Climate Action, and Sustainable Living*.
- **Sound & Playback Controls:** Tap-to-pause, mute/unmute toggle, and visibility-aware viewport autoplay.

### 4. Sustainability Challenges & Campaigns
- **Action Challenges:** Join community challenges (e.g., *Plant 5 Trees*, *Plastic-Free Week*) with personal progress counters and completion tracking.
- **Campaign Management:** Create grassroots campaigns with participant rosters, target deadlines, and location criteria.
- **Eco-Actions & Point Scoring:** Verify submitted eco-actions and calculate authenticated user points without client-side score manipulation.

### 5. Notifications & Engagement
- **Database Trigger Pipeline:** Automated PostgreSQL trigger functions fire on likes, follows, comments, and replies without relying on client-side dispatch.
- **Secure Mention RPC:** Dedicated `create_mention_notifications()` stored procedure with user validation, self-mention filtering, and duplicate protection.
- **Live Counter & Badging:** Instant unread badge display in the navigation bar with mark-as-read filtering.

### 6. Multilingual Accessibility
- **27 Fully Supported Languages:** Native language switching including **English, Marathi, Hindi, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Odia, Punjabi, Sanskrit, Urdu, Spanish, French, German, Russian, Japanese, Korean, Chinese, Portuguese, Italian, Turkish, Swahili, Indonesian**, and more.
- **Persistent Language Preference:** Stored across browser sessions with auto-detection via `i18next-browser-languagedetector`.

---

## 6. What Makes NisargConnect Unique?

| Feature Dimension | Generic Social Media (Instagram, X) | Traditional Air Quality Portals | NisargConnect |
| :--- | :--- | :--- | :--- |
| **Primary Focus** | General entertainment & commercial ads | Raw scientific charts | **Community-driven environmental action & telemetry** |
| **Environmental Telemetry** | None | Raw station tables without social context | **Live AQI & multi-pollutant graphs embedded directly into the platform** |
| **Educational Video Content** | Mixed algorithms & commercial reels | Rare / Static text documents | **Curated EcoVibes reels partitioned by 8 ecological categories** |
| **Actionable Challenges** | Passive consumption | None | **Interactive sustainability goals with verified progress counters** |
| **Multilingual Reach** | Fragmented translation | Typically English-only | **27 native languages with localized Devanagari hashtag support** |
| **Community Ownership** | Corporate advertising model | Government/Institutional only | **Grassroots citizen reporting, issue logging, and campaign organizing** |

---

## 7. System Architecture

The application adopts a modern, decoupled architecture: a React 19 Single Page Application communicating directly with managed Supabase cloud services over HTTPS REST and WebSockets, complemented by public scientific telemetry APIs.

```mermaid
flowchart TD
    subgraph Client["🖥️ Frontend Client (React 19 + Vite 8)"]
        UI["Tailwind CSS v4 & Lucide Icons"]
        Router["React Router v7 (SPA Navigation)"]
        State["Context Layer (AuthContext & AppContext)"]
        I18n["i18next (27 Languages)"]
        Charts["Recharts (Telemetry Trend Charts)"]
    end

    subgraph CDN["☁️ Edge Hosting & CDN"]
        Vercel["Primary: Vercel Edge Network (vercel.json)"]
        Render["Secondary: Render Global CDN (render.yaml)"]
    end

    subgraph Supabase["⚡ Supabase Managed Backend (PostgreSQL 15+)"]
        Auth["Supabase Auth (JWT & Session Management)"]
        Postgres[("PostgreSQL Database")]
        RLS["Row Level Security (RLS Policies)"]
        Triggers["Database Triggers (5 Notification Handlers)"]
        RPC["Stored Procedures (create_mention_notifications)"]
        Storage["Supabase Storage ('images' Bucket)"]
        Realtime["Realtime WebSocket Channels"]
    end

    subgraph Telemetry["🌐 External Open Telemetry APIs"]
        Meteo["Open-Meteo Air Quality & Weather API"]
        Copernicus["Copernicus CAMS Atmospheric Model"]
        Geo["BigDataCloud Geocoding API"]
    end

    CDN --> Client
    Client -->|HTTPS REST| Router
    Router --> State
    State -->|JWT Authenticated Requests| Supabase
    State -->|Public Telemetry Requests| Telemetry

    Auth --> Postgres
    Postgres --- RLS
    Postgres --- Triggers
    Postgres --- RPC
    Triggers -->|Automated Insert| Postgres
    Storage -->|Verified Image URLs| Postgres
    Realtime -.->|Live Table Updates| State
```

---

## 8. Application User Flow

### 1. Visitor to Authenticated User
```mermaid
flowchart TD
    Start["Visitor lands on /"] --> Explore["Browse Feed, EcoVibes, and Nisarg Pulse (Read-Only)"]
    Explore --> Action{"Attempt to Post, Like, or Join Challenge?"}
    Action -- "No" --> Stay["Continue browsing as Guest"]
    Action -- "Yes" --> AuthCheck{"Authenticated?"}
    AuthCheck -- "No" --> Prompt["Display Sign-In Modal / Redirect to /login"]
    Prompt --> AuthChoice{"Choose Auth Option"}
    AuthChoice --> Login["Enter Email & Password"]
    AuthChoice --> Reg["Register New Profile on /register"]
    Reg --> CreateProfile["Auto-create Profile row in profiles table"]
    Login --> IssueJWT["Supabase issues JWT & persists session in localStorage"]
    CreateProfile --> IssueJWT
    IssueJWT --> AppAccess["Full Authenticated Access (Post, Like, Comment, Join)"]
```

### 2. Post Creation, Likes, Comments, and Nested Replies
```mermaid
flowchart TD
    User["Authenticated User"] --> CreatePost["Compose Post on Feed / Modal"]
    CreatePost --> HasPhoto{"Attach Image?"}
    HasPhoto -- "Yes" --> Upload["Upload to Supabase Storage 'images' bucket"]
    Upload --> GetURL["Obtain public HTTPS image URL"]
    HasPhoto -- "No" --> SavePost["Insert row into 'posts' table"]
    GetURL --> SavePost
    SavePost --> Mentions{"Contains @username?"}
    Mentions -- "Yes" --> CallRPC["Execute create_mention_notifications() RPC"]
    Mentions -- "No" --> FeedUpdate["Optimistically prepend post to Feed"]

    FeedUpdate --> SocialAction{"Community Interactions"}
    SocialAction --> Like["Click Heart / Double-Tap Card"]
    Like --> DB_Like["Insert row into 'likes' table"]
    DB_Like --> Trigger1["Trigger 'on_like_created_notification' fires"]
    Trigger1 --> Notif1["Notification row auto-created for post author"]

    SocialAction --> Comment["Write Comment"]
    Comment --> IsReply{"Replying to Comment?"}
    IsReply -- "Yes" --> SetParent["Bind parent_id to target comment UUID"]
    IsReply -- "No" --> TopLevel["Leave parent_id NULL"]
    SetParent --> DB_Comment["Insert into 'comments' table"]
    TopLevel --> DB_Comment
    DB_Comment --> Trigger2["Trigger 'on_comment_created_notification' fires"]
    Trigger2 --> Notif2["Notification auto-created for post/comment author"]
```

### 3. Sustainability Challenges & Campaigns
```mermaid
flowchart TD
    User["User on /challenges or /campaigns"] --> ViewList["Explore Active Challenges & Campaigns"]
    ViewList --> Action{"Select Action"}
    
    Action -- "Join Challenge" --> InsertUC["Insert into 'user_challenges' (status: in-progress)"]
    InsertUC --> TrackProgress["Log verified eco-actions"]
    TrackProgress --> Increment["Increment progress counter"]
    Increment --> TargetReached{"progress == target_count?"}
    TargetReached -- "Yes" --> MarkDone["Update status to 'completed'"]
    TargetReached -- "No" --> InProgress["Maintain in-progress status"]

    Action -- "Join Campaign" --> InsertCP["Insert into 'campaign_participants' table"]
    InsertCP --> IncrementRoster["Atomic increment of campaign participants_count"]
    
    Action -- "Create Campaign" --> Form["Fill title, description, category, and target goal"]
    Form --> InsertCamp["Insert into 'campaigns' table (auto-join as creator)"]
```

---

## 9. Database Architecture

The backend database is built on **PostgreSQL 15+** managed via Supabase, enforcing strict relational integrity, foreign key constraints, Row Level Security (RLS), and automated database triggers.

### Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    PROFILES ||--o{ POSTS : "creates"
    PROFILES ||--o{ LIKES : "submits"
    PROFILES ||--o{ COMMENTS : "writes"
    PROFILES ||--o{ ISSUES : "reports"
    PROFILES ||--o{ ECO_ACTIONS : "performs"
    PROFILES ||--o{ USER_CHALLENGES : "participates"
    PROFILES ||--o{ CAMPAIGNS : "creates"
    PROFILES ||--o{ CAMPAIGN_PARTICIPANTS : "joins"
    PROFILES ||--o{ NOTIFICATIONS : "receives"
    
    POSTS ||--o{ LIKES : "receives"
    POSTS ||--o{ COMMENTS : "contains"
    POSTS ||--o{ NOTIFICATIONS : "referenced_in"
    
    COMMENTS ||--o{ COMMENTS : "replies_to (parent_id)"
    COMMENTS ||--o{ NOTIFICATIONS : "referenced_in"
    
    CHALLENGES ||--o{ USER_CHALLENGES : "tracked_by"
    CAMPAIGNS ||--o{ CAMPAIGN_PARTICIPANTS : "includes"

    PROFILES {
        uuid id PK
        string username UK
        string full_name
        string avatar_url
        string bio
        integer eco_points
        timestamp created_at
        timestamp updated_at
    }

    POSTS {
        uuid id PK
        uuid user_id FK
        text content
        string image_url
        timestamp created_at
        timestamp updated_at
    }

    LIKES {
        uuid id PK
        uuid user_id FK
        uuid post_id FK
        timestamp created_at
    }

    COMMENTS {
        uuid id PK
        uuid post_id FK
        uuid user_id FK
        uuid parent_id FK "References comments.id (Self-Referential)"
        text content
        timestamp created_at
    }

    ISSUES {
        uuid id PK
        uuid user_id FK
        string title
        text description
        string location
        float latitude
        float longitude
        string status
        string severity
        string image_url
        timestamp created_at
    }

    CHALLENGES {
        uuid id PK
        string title
        text description
        string category
        integer target_count
        integer points
        boolean is_active
        timestamp start_date
        timestamp end_date
        timestamp created_at
    }

    USER_CHALLENGES {
        uuid id PK
        uuid user_id FK
        uuid challenge_id FK
        integer progress
        string status
        timestamp completed_at
        timestamp created_at
    }

    CAMPAIGNS {
        uuid id PK
        uuid creator_id FK
        string title
        text description
        string category
        integer goal
        integer participants_count
        timestamp start_date
        timestamp end_date
        timestamp created_at
    }

    CAMPAIGN_PARTICIPANTS {
        uuid id PK
        uuid campaign_id FK
        uuid user_id FK
        timestamp joined_at
    }

    ECO_ACTIONS {
        uuid id PK
        uuid user_id FK
        string action_type
        integer points_earned
        text description
        boolean verified
        timestamp created_at
    }

    NOTIFICATIONS {
        uuid id PK
        uuid recipient_id FK
        uuid actor_id FK
        string type "like | follow | comment | reply | mention"
        uuid entity_id
        uuid post_id FK
        uuid comment_id FK
        text message
        boolean is_read
        timestamp created_at
    }
```

### Database Security & Automations
1. **Row Level Security (RLS):** Every table has RLS enabled (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`).
   - Public read permissions on public posts, comments, profiles, challenges, and campaigns.
   - Strict owner-only modifications on profile rows, post editing/deletion, and notification status updates.
   - Direct user `INSERT` operations on the `notifications` table are denied (`TO authenticated WITH CHECK (false)`), preventing notification forgery.
2. **Automated Notification Triggers:**
   - `on_like_created_notification`: Creates a notification row when a post is liked (skips self-likes).
   - `on_like_deleted_notification`: Cleans up the corresponding notification when a post is unliked.
   - `on_comment_created_notification`: Creates a notification for root comments (sent to post author) or nested replies (sent to target comment author).
   - `on_comment_deleted_notification`: Cleans up notifications when comments are removed.
3. **Stored Procedures (`SECURITY DEFINER`):**
   - `create_mention_notifications(p_post_id, p_comment_id, p_usernames)`: Resolves usernames to UUIDs with `search_path = public, pg_temp`, enforces self-mention prevention, and atomically creates mention records.

---

## 10. Technology Stack

| Category | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React | `^19.2.8` | Component-driven declarative user interface |
| **Build Tool & Bundler** | Vite (Rolldown) | `^8.3.0` | Ultra-fast development server and optimized production static assets |
| **Styling & Design System** | Tailwind CSS | `^4.3.3` | Modern utility-first styling with `@theme` token definitions |
| **Routing** | React Router DOM | `^7.18.4` | Single-page client-side routing, deep linking, and navigation |
| **Backend & Database** | Supabase PostgreSQL | `15+` | Managed relational database, Row Level Security, triggers, and RPCs |
| **Authentication** | Supabase Auth | `^2.117.3` | Secure email/password authentication and persistent session management |
| **Cloud Storage** | Supabase Storage | `v2 API` | Secure hosting for user-uploaded eco-action evidence images |
| **Realtime Engine** | Supabase Realtime | `v2 API` | Live WebSocket subscriptions for instant updates |
| **Charts & Visualizations** | Recharts | `^3.10.1` | Responsive 72-hour historical trend and pollutant curves |
| **Iconography** | Lucide React | `^1.47.0` | Clean, lightweight SVG icon library |
| **Internationalization** | react-i18next / i18next | `^17.0.16` | 27-language localized translation engine |
| **Date & Time Utilities** | date-fns | `^4.4.0` | Time calculations, relative formatting, and story expiration tracking |
| **Telemetry & Sensor APIs** | Open-Meteo & Copernicus CAMS | REST API | Worldwide air quality, particulate matter, and weather data |
| **Reverse Geocoding** | BigDataCloud | REST API | Client-side geolocation coordinates-to-locality resolution |
| **Testing Framework** | Node.js Test Runner | `node:test` | Native automated test runner executing 215 comprehensive unit tests |
| **Linter** | Oxlint | `^1.81.0` | Fast Rust-based JavaScript and React code linter |

---

## 11. Project Folder Structure

```text
NisargConnect/
├── .vscode/                       # Workspace editor configuration
│   └── settings.json              # Suppresses CSS unknownAtRules for Tailwind v4
├── public/                        # Static edge files & multimedia
│   ├── favicon.svg                # Application brand favicon
│   ├── icons.svg                  # SVG symbol sheet
│   ├── _redirects                 # Edge SPA rewrite rules (/* -> /index.html 200)
│   └── videos/                    # Local environmental video assets for EcoVibes reels
├── src/                           # Application source code
│   ├── assets/                    # Static brand assets (hero.png, logos)
│   ├── components/                # Modular React component library
│   │   ├── auth/                  # ProtectedRoute, AuthBanner
│   │   ├── campaigns/             # CampaignCard, CreateCampaignModal
│   │   ├── challenges/            # ChallengeCard
│   │   ├── eco-action/            # EcoActionModal
│   │   ├── explore/               # TopicCard, ExploreDetailModal
│   │   ├── feed/                  # PostCard, CreatePost, CommentSection, CommentModal
│   │   ├── home/                  # HeroBanner, QuickStats
│   │   ├── layout/                # AppLayout, Navbar, Footer, MobileDrawer
│   │   ├── profile/               # EditProfileModal, StatsCards
│   │   ├── pulse/                 # PulseMetrics, PulseChart, PulseLocationSelector
│   │   ├── reels/                 # ReelCard, ReelCommentsModal
│   │   ├── report-issue/          # ReportIssueModal
│   │   ├── stories/               # StoriesBar, StoryViewerModal
│   │   └── ui/                    # Reusable Button, Dialog, Badge primitives
│   ├── config/                    # System configurations (ecoActionsConfig.js)
│   ├── context/                   # React Context Providers (AppContext, AuthContext)
│   ├── data/                      # Initial seed datasets & geographic registries
│   │   ├── exploreTopics.js       # Curated topic directory
│   │   ├── mockData.js            # Offline fallback records
│   │   ├── mockPosts.js           # Seed environmental actions
│   │   ├── mockReels.js           # Video metadata & category definitions
│   │   └── mockStories.js         # Community story models
│   ├── i18n/                      # Localization engine
│   │   ├── index.js               # i18next initialization & language detector
│   │   └── locales/               # 27 JSON localization translation dictionaries
│   ├── lib/                       # Supabase client connector (supabase.js)
│   ├── pages/                     # Routed page views (Home, Pulse, EcoVibes, etc.)
│   ├── services/                  # Business logic services
│   │   ├── notificationService.js # Notification fetching, reading, and count APIs
│   │   └── pulseService.js        # AQI calculations, sensor fusion, Open-Meteo client
│   └── utils/                     # Helper functions (cn.js, formatTime.js, authErrors.js)
├── supabase/                      # Database migrations & verification scripts
│   ├── schema.sql                 # Baseline schema, initial tables & RLS policies
│   ├── migrations/                # Chronological, idempotent PostgreSQL migration files
│   └── 09_VERIFY_NOTIFICATIONS_AFTER_MIGRATION.sql # Read-only readiness scorecard
├── test/                          # Comprehensive automated unit & integration test suites
├── render.yaml                    # Render.com Blueprint declarative Infrastructure-as-Code
├── vercel.json                    # Vercel SPA routing rewrite configuration
├── package.json                   # Project dependencies and execution scripts
└── vite.config.js                 # Vite build configuration
```

---

## 12. Getting Started

Follow these steps to set up and run NisargConnect locally:

### 1. Prerequisites
- **Node.js:** `v20.19.0` or `>=22.12.0` (Node 22 LTS recommended)
- **npm:** `v10.0.0` or higher
- **Git:** Installed on your local machine

### 2. Clone the Repository
```bash
git clone https://github.com/VarsharaniPatil0922/Nisarg_Connect.git
cd Nisarg_Connect
```

### 3. Install Dependencies
```bash
npm ci --include=optional
```
*Note: The `--include=optional` flag ensures platform-specific native binaries (e.g. `@rolldown/binding-*` and `@tailwindcss/oxide-*`) are installed cleanly across Windows, macOS, and Linux.*

### 4. Configure Environment Variables
Copy the example environment template and add your Supabase credentials:
```bash
cp .env.example .env.local
```
Edit `.env.local` with your preferred editor and populate:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 5. Start Local Development Server
```bash
npm run dev
```
Navigate to **`http://localhost:5173/`** in your browser.

### 6. Run the Test Suite
```bash
npm test
```
Executes all 215 tests via the native Node.js test runner.

### 7. Run Code Linter
```bash
npm run lint
```

### 8. Build for Production
```bash
npm run build
```
Generates an optimized static production bundle in `./dist/`.

---

## 13. Environment Variables

The application relies strictly on client-safe, public environment variables prefixed with `VITE_`. All environment variables are documented below:

| Variable Name | Type | Required? | Purpose & Description |
| :--- | :---: | :---: | :--- |
| `VITE_SUPABASE_URL` | String | **Yes** | Your Supabase Project HTTPS endpoint (`https://<project-ref>.supabase.co`). |
| `VITE_SUPABASE_ANON_KEY` | String | **Yes** | Your Supabase public anonymous API key (used by the browser client). |
| `VITE_OPENAQ_API_KEY` | String | *No* | OpenAQ v3 key for secondary ground sensor verification. *(Falls back to Open-Meteo if omitted).* |

> [!CAUTION]
> **Security Reminder:** Never define or supply `SUPABASE_SERVICE_ROLE_KEY` in frontend configuration files. Vite injects all `VITE_*` variables into client-side bundles, making them visible to end users. Service role keys must remain strictly confidential.

---

## 14. Deployment Guide

### A. Deploying to Vercel (Primary)
The repository includes a committed [`vercel.json`](vercel.json) that automatically configures Single Page Application (SPA) routing rewrites:

1. Sign in to [Vercel](https://vercel.com/) and click **Add New... &rarr; Project**.
2. Select your repository: **`VarsharaniPatil0922/Nisarg_Connect`** (Branch: `main`).
3. Verify project configuration:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `<your-supabase-anon-key>`
5. Click **Deploy**. Vercel will build and assign your production domain.

---

### B. Deploying to Render.com (Secondary)
The project includes a declarative [`render.yaml`](render.yaml) Blueprint:

1. Sign in to the [Render Dashboard](https://dashboard.render.com/) and click **New + &rarr; Blueprint**.
2. Connect your GitHub repository: **`VarsharaniPatil0922/Nisarg_Connect`** (Branch: `main`).
3. Render reads `render.yaml` and provisions a **Static Site** with:
   - **Service Name:** `nisargconnect`
   - **Build Command:** `npm ci --include=optional && npm run build`
   - **Publish Directory:** `./dist`
   - **Node Version:** `22.14.0`
   - **Routing Rewrites:** Source `/*` &rarr; Destination `/index.html` (complemented by `public/_redirects`)
4. When prompted, enter your environment variables (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`).
5. Click **Apply**. Render will deploy to global CDN edges.

---

### C. Supabase Authentication Redirect Configuration
For Supabase Auth email confirmation and password reset links to redirect back to your live production sites:
1. Open your **Supabase Project Dashboard**.
2. Navigate to **Authentication &rarr; URL Configuration**.
3. Under **Redirect URLs**, add:
   - `https://nisarg-connect.vercel.app/**`
   - `https://nisargconnect.onrender.com/**`
   - `http://localhost:5173/**` (for local development)
4. Set **Site URL** to your primary production domain: `https://nisarg-connect.vercel.app/`.

---

## 15. Testing and Quality Assurance

NisargConnect incorporates a comprehensive automated testing suite written using Node.js's native test runner (`node:test`). Tests run directly against application services, data normalizers, and security constraints without fragile external mock bloat.

### Verified Test Results

```text
> nisargconnect@0.0.0 test
> node --test test/**/*.test.js

ℹ tests 215
ℹ suites 1
ℹ pass 215
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

### Test Coverage Highlights

| Test Suite File | Coverage Scope |
| :--- | :--- |
| [`test/notifications.test.js`](test/notifications.test.js) | Notification trigger validation, mention deduplication, self-notification filtering, and unread counters. |
| [`test/pulseService.test.js`](test/pulseService.test.js) | US EPA AQI mathematical breakpoints, European CAQI normalization, 72-hour timeline alignment, and sensor fallbacks. |
| [`test/pulseIntegration.test.js`](test/pulseIntegration.test.js) | Real-time telemetry parsing, mission generation, and geographic reverse geocoding error resilience. |
| [`test/challengesAndCampaigns.test.js`](test/challengesAndCampaigns.test.js) | Challenge progress limits, campaign participant increment/decrement, and RLS participation constraints. |
| [`test/ecoActionsAndPoints.test.js`](test/ecoActionsAndPoints.test.js) | User isolation of points calculations and prevention of client-side point manipulation. |
| [`test/commentsAndShare.test.js`](test/commentsAndShare.test.js) | One-level nested replies grouping, input sanitization, and author permission checks. |
| [`test/bookmarkSync.test.js`](test/bookmarkSync.test.js) | Cross-component bookmark synchronization across Feed, Explore, SavedPosts, and Reels. |
| [`test/storiesAndInstagramFeed.test.js`](test/storiesAndInstagramFeed.test.js) | 24-hour expiration calculations, circular carousel boundaries, and Devanagari hashtag parsing. |
| [`test/reelsAndExplore.test.js`](test/reelsAndExplore.test.js) | Video category filtering, follow state toggling, and layout index computations. |

---

## 16. Security

NisargConnect follows defense-in-depth principles across its frontend and database:

1. **Row Level Security (RLS) Enforcement:** Every table in the PostgreSQL database enforces strict access policies. Anonymous users can never modify or delete records.
2. **Notification Integrity:** Direct user `INSERT` operations on the `notifications` table are blocked at the database engine level. Notifications can only be generated through validated PostgreSQL database triggers or the `create_mention_notifications()` stored procedure.
3. **Secure Function Execution:** All database functions utilize `SECURITY DEFINER` with fixed, explicit search paths (`SET search_path = public, pg_temp`), neutralizing search-path hijacking attacks. Unnecessary execution privileges are revoked from `PUBLIC` and `anon`.
4. **Environment Isolation:** Zero private secrets are committed to Git. `.env`, `.env.local`, and production keys are strictly ignored via `.gitignore`.
5. **MIME-Type & Payload Validation:** File uploads to Supabase Storage are restricted to verified image MIME types (JPEG, PNG, WebP) with SVG upload denial to prevent cross-site scripting (XSS).

---

## 17. Troubleshooting

### 1. PowerShell Script Execution Block on Windows
- **Symptom:** `npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system.`
- **Solution:** PowerShell's execution policy defaults to `Restricted`. Open PowerShell and run:
  ```powershell
  Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force
  ```

### 2. Missing Native Rolldown Bindings on Linux / Render
- **Symptom:** `Cannot find native binding. Missing module: @rolldown/binding-linux-x64-gnu`
- **Solution:** Vite 8 requires Node `>=20.19.0 || >=22.12.0`. Ensure `NODE_VERSION` is set to `22.14.0` (or `22`) in `render.yaml` and install packages using `npm ci --include=optional`.

### 3. SPA Route Returns 404 on Refresh
- **Symptom:** Navigating to `/notifications` or `/pulse` works via links, but refreshing returns a 404 error from the host.
- **Solution:** Static hosting requires rewriting all paths to `/index.html`. Verify that [`vercel.json`](vercel.json) (for Vercel) or [`render.yaml`](render.yaml) and [`public/_redirects`](public/_redirects) (for Render) are present in the repository root.

### 4. Dev Server Port Collision (`EADDRINUSE`)
- **Symptom:** `Port 5173 is in use, trying another one...`
- **Solution:** A background Vite process is holding port 5173. Terminate it via PowerShell:
  ```powershell
  Get-Process node | Stop-Process -Force
  ```

### 5. Supabase Auth Redirects to Localhost in Production
- **Symptom:** Password reset or confirmation emails redirect users to `http://localhost:5173` instead of the live site.
- **Solution:** Go to **Supabase Dashboard &rarr; Authentication &rarr; URL Configuration** and update the **Site URL** to your live production domain (e.g. `https://nisarg-connect.vercel.app/`).

---

## 18. Future Scope

While NisargConnect is fully functional in production, the following capabilities represent natural extensions for future releases:

- [ ] **Mobile Native Client:** Packaging the responsive application as native Android and iOS apps using Capacitor or React Native.
- [ ] **Direct Messaging:** Peer-to-peer end-to-end encrypted chat between community members and local campaign organizers.
- [ ] **IoT Micro-Sensor Integration:** Direct ingestion API for low-cost ESP32 / Arduino particulate matter sensors deployed by schools and neighborhood associations.
- [ ] **Interactive Geo-Map Layer:** Leaflet / Mapbox spatial overlay for visualizing reported community environmental issues and cleanup drives.
- [ ] **Decentralized Carbon Ledger:** Cryptographic proof-of-action verification for corporate environmental sponsorship and green credits.

---

## 19. Individual Developer & Project Ownership

**Developed independently by Varsharani Patil.**

> **Solo Developer Statement:**  
> NisargConnect is an individual, independently executed engineering project. The entire conceptualization, system architecture, UI/UX design, frontend component engineering, Supabase database modeling, SQL migration authoring, security rules, automated testing suite, and multi-cloud deployment were carried out solely by **Varsharani Patil**.

- **GitHub Profile:** [@VarsharaniPatil0922](https://github.com/VarsharaniPatil0922)
- **Project Repository:** [VarsharaniPatil0922/Nisarg_Connect](https://github.com/VarsharaniPatil0922/Nisarg_Connect)

---

## 20. License & Acknowledgements

### License
This project is currently maintained as an individual portfolio and academic engineering project under [Varsharani Patil](https://github.com/VarsharaniPatil0922). All rights reserved. Open-source distribution terms may be referenced in future releases.

### Acknowledgements
Special thanks to the open-source projects, scientific APIs, and developer platforms that make NisargConnect possible:
- **[Open-Meteo](https://open-meteo.com/):** For free, open, and CORS-accessible atmospheric and weather telemetry.
- **[Copernicus CAMS](https://atmosphere.copernicus.eu/):** For global atmospheric modeling data.
- **[Supabase](https://supabase.com/):** For the managed PostgreSQL, Auth, and Storage infrastructure.
- **[BigDataCloud](https://www.bigdatacloud.com/):** For client-side reverse geocoding services.
- **[Lucide](https://lucide.dev/):** For clean, open-source icons.
- **[Unsplash](https://unsplash.com/):** For environmental imagery and seed photography.
