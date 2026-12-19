About This App: MEGA Marketplace 🇩🇿

Developer Handover & System Architecture Documentation

Everything a developer needs to know to understand, run, maintain, and expand the MEGA Marketplace platform.

1. Project Overview & Identity

App Name: MEGA Marketplace

Niche: Comprehensive Algerian Classifieds & C2C / B2C Marketplace (سوق إعلانات مبوبة ومنصة تجارة محلية للمجتمع الجزائري).

Target Market: Algeria (الجزائر).

Brand Identity & Colors (Strict Token Rule):

Brand Pink: #C82C8C (Primary Action & Brand)

Brand Purple: #8A1D9D (Secondary Brand & Gradients)

Note: Do not alter the brand colors unless explicitly instructed.

Currency: Algerian Dinar — DZD / د.ج / DA.

Localization & Languages:

Trilingual support: Arabic (العربية), French (Français), and English (English).

Full RTL (Right-to-Left) support when Arabic is active, and LTR for French and English.

Geographic Coverage:

All 69 Algerian Wilayas (Wilaya codes 01 to 69 with full administrative names and communes) mapped in src/lib/algeria-locations.ts.

Algerian Phone & Contact System:

Strict validation for Algerian phone numbers (Mobile prefixes: 05, 06, 07; Landlines: 02, 03, 04; and international format +213).

Direct seller contact buttons via WhatsApp API (https://wa.me/213...) and direct phone dialer (tel:).

Local Delivery & Payment Integrations:

Payment: Cash on Delivery (COD / الدفع عند الاستلام), BaridiMob (بريدي موب), CCP, Hand-to-hand (Main propre / يد بيد).

Delivery: Yalidine Express, ZR Express, Procolis, Maystro, Kazi Tour, Nord & Sud, plus Custom/Private Sellers Delivery.

2. Technology Stack & Frameworks

Layer Technology Details
Full-Stack Framework TanStack Start v1 Modern full-stack React framework with SSR, Edge runtime compatibility (Nitro), and file-based routing.
UI Library React 19.2 React 19 concurrent features, Server Functions (createServerFn).
Routing TanStack Router File-based type-safe routing under src/routes/ with auto-generated tree in src/routeTree.gen.ts.
Styling Tailwind CSS v4 Modern CSS-first Tailwind (src/styles.css) using native @theme variables; no legacy tailwind.config.js.
Component Kit shadcn/ui + Radix UI Accessible headless primitives (@radix-ui/react-*), Lucide Icons (lucide-react), Sonner toasts.
Data Fetching & State TanStack Query v5 React Query for client caching, background refetching, and hydration.
Forms & Validation React Hook Form + Zod 4 Type-safe form validation for ad publishing, auth, and search filters.
Build Tool & Bundler Vite 8 + Rolldown Ultra-fast HMR and compilation.
Testing Vitest + Testing Library Unit & integration tests under src/test/ (vitest run).
Strict Linting Engine ESLint 9 + Oxlint Enforces anti-slop rules, no unchecked types, and strict code hygiene.

3. Backend, Database & Cloud Infrastructure

The application runs on Supabase (PostgreSQL + Auth + Storage):

Client Setup & Configuration

Client SDK: @supabase/supabase-js v2.

Client Instance: Located at src/integrations/supabase/client.ts. Import via:

import { supabase } from "@/integrations/supabase/client";

Server-side functions: Protected server functions attach auth tokens via src/start.ts and attachSupabaseAuth.

Core Database Tables & Models

public.profiles: User profiles (linked to auth account id, full name, phone number, wilaya, commune, avatar URL, verification badge is_verified, account status ACTIVE / BANNED).

public.user_roles: RBAC permissions table mapping user_id to enum app_role (user, moderator, admin, super_admin).

public.categories: Marketplace categories (slug, localized names in AR/FR/EN, icon, order, dynamic fields definition).

public.ads: Classified listings (title, description, price, currency, category_id, user_id, wilaya, commune, images array, delivery options, status: PENDING, ACTIVE, REJECTED, SOLD, EXPIRED, is_featured).

public.delivery_companies: Dynamic delivery providers (name, tracking URL template, supported wilayas, base rates, active flag).

public.platform_settings: Key-value settings table for site-wide configuration (site name, logo URL, maintenance mode, free ad limits).

public.conversations & public.messages: Real-time buyer-seller chat system with read receipts.

public.favorites & public.saved_searches: User bookmarks and saved search alerts.

public.reports: Abuse, scam, and content moderation reports reviewed by admins.

public.notifications: In-app notifications (ad approval, message alerts, system updates).

public.public_seller_profiles: Secure public PostgreSQL view that exposes seller info without leaking private account data.

Storage Buckets

marketplace-media: Private storage bucket with owner-scoped folders ({user_id}/*) for ad photos and user avatars. Access is protected via RLS storage policies.

4. Directory Structure Map

├── drizzle/
│ └── migrations/ # SQL migration snapshots & schema updates
├── src/
│ ├── assets/ # Static brand assets (hero banner, logos)
│ ├── components/ # Reusable React components
│ │ ├── ui/ # shadcn/ui components (button, dialog, input, etc.)
│ │ ├── AdCard.tsx # Standard listing card with price, wilaya, and photo
│ │ ├── AdForm.tsx # Listing creation & edit form (images, delivery, specs)
│ │ ├── AdminShell.tsx # Sidebar & header for /admin routes
│ │ ├── DashboardShell.tsx # User portal navigation & layout
│ │ ├── Header.tsx # Main navigation, language switcher, auth buttons
│ │ ├── Footer.tsx # Footer with links, Algerian wilayas, and legal notice
│ │ └── HeroCarousel.tsx # Homepage promotional slides
│ ├── hooks/ # Custom React hooks (e.g. use-mobile)
│ ├── integrations/
│ │ └── supabase/ # Auto-generated Supabase client and TypeScript types
│ ├── lib/ # Utilities and business logic
│ │ ├── algeria-locations.ts # Full data for 69 Wilayas, Communes, and phone validators
│ │ ├── auth.tsx # AuthProvider, useAuth hook, role checks
│ │ ├── i18n.tsx # LanguageContext (AR, FR, EN) and RTL direction controller
│ │ ├── marketplace.ts # Listing helpers, currency formatting, status badges
│ │ └── utils.ts # Tailwind class merging (cn utility)
│ ├── routes/ # File-based routes (TanStack Router)
│ │ ├── __root.tsx # Root layout with QueryClient, Toaster, and Lang provider
│ │ ├── index.tsx # Homepage (Hero, Categories, Recent Ads, Featured)
│ │ ├── login.tsx # Email & OAuth login
│ │ ├── signup.tsx # Registration with Algerian phone requirement
│ │ ├── search.tsx # Filter ads by Wilaya, Category, Price, and Keywords
│ │ ├── ads.$id.tsx # Listing detail view (Gallery, Seller contact, WhatsApp)
│ │ └── _authenticated/ # Protected routes (Requires logged-in session)
│ │ ├── dashboard._.tsx # User listings, create ad, profile, edit ad
│ │ ├── messages.tsx # Live chat between buyer and seller
│ │ ├── favorites.tsx # Saved listings
│ │ └── admin._.tsx # Admin panel (Users, Listings, Categories, Reports, Delivery)
│ ├── styles.css # Tailwind CSS v4 root stylesheet
│ └── start.ts # TanStack Start server bootstrap & auth attacher
├── tools/
│ └── oxlint/ # Strict linting rules (anti-slop, no-any, explicit guards)
├── package.json
├── tsconfig.json
└── vite.config.ts

5. Security & Permission Architecture

Role-Based Access Control (RBAC):

Roles: user (default), moderator, admin, super_admin.

Roles are strictly isolated in public.user_roles and checked using SECURITY DEFINER database functions (is_admin(), is_super_admin()).

Rule: Never check or derive roles from user-editable fields in profiles or JWT user metadata.

Row Level Security (RLS):

Every table has RLS enabled with explicit SELECT, INSERT, UPDATE, DELETE policies.

Ads editing is restricted to auth.uid() = user_id or users with admin / super_admin roles.

banned users are barred from inserting or updating listings via is_active_user(auth.uid()).

Protected Owner Account:

Owner UUID: e6122bee-b356-4f1c-b82a-e598ab4cf345 (abdelmadjidalliche@gmail.com) is designated as super_admin.

6. Coding Standards & Strict Linting Rules

This project enforces strict code quality through ESLint 9 and Oxlint (npm run lint). Violating these rules will cause build/lint failures:

No Type Assertions (as): Avoid as Type casts; use type narrowing, guards, or Zod schemas.

No any Types: All parameters, returns, and variables must have explicit, concrete TypeScript types.

No console.log: Remove debug logs before committing; use production error reporting if needed.

Explicit Conditions: Always check value !== null && value !== undefined rather than truthy coercion on objects or numbers.

Braces on Every Control Flow: Every if, else, for, and while must have explicit curly braces { ... }.

Named Imports Only: Do not use import * as Foo from '...'.

Export Return Types: Explicit return types on all exported functions and hooks.

7. How to Run & Develop Locally

# 1. Clone the repository

git clone <repository-url>
cd mega-marketplace

# 2. Install dependencies (Node 20+ or Bun recommended)

npm install

# or

bun install

# 3. Environment variables

# Ensure .env contains the required connection variables:

# VITE_SUPABASE_URL=<YOUR_PROJECT_URL>

# VITE_SUPABASE_PUBLISHABLE_KEY=<YOUR_ANON_KEY>

# 4. Start local development server (Runs on port 8080 by default)

npm run dev

# 5. Run tests & strict linter

npm run test # Vitest suite
npm run lint # Strict ESLint + Oxlint check

8. Immediate Roadmap & Next Priorities

Super Admin Dashboard Pages: Complete the dedicated /admin/delivery and /admin/settings management UI.

Message Notification Counter: Add a dedicated unread message badge on the Header chat icon, separate from general notifications.

Algerian SMS Phone Verification: Integrate an SMS gateway for Algerian mobile numbers to prevent fake accounts.

Follow Seller Feature: Enable buyers to follow trusted sellers and receive alerts when new ads are posted.

Interactive Image Zoom & Optimization: Add a lightweight lightbox/zoom modal for product galleries.
