# MEGA Marketplace — Phase 1: Multi-Account Audit & Structural Plan

## 1. Current schema audit (Supabase, project wyjgplzjhivamvwkpvji)

Tables (24): profiles, user_roles, legacy_user_imports, categories, ads, favorites, saved_searches, conversations, conversation_participants, messages, notifications, reports, contact_messages, delivery_companies, platform_settings, phone_verifications, ad_views, follows, user_blocks, seller_reviews, category_fields, (public_seller_profiles view).

Key entities:
- Identity: `profiles` (1 row per auth user). Columns: id (PK → auth.users), email, name, phone, whatsapp, avatar, cover_image, bio, wilaya, commune, is_verified, status, legacy_user_id, last_seen_at, show_phone, delivery_options, payment_options, account_type (individual|business), onboarding_completed, favorite_categories, email_verified/phone_verified + timestamps.
- Roles: `user_roles` (user_id, role user|admin|super_admin).
- Listings: `ads` (id, title, description, price, negotiable, condition, status, is_featured, views, likes_count, images, wilaya, commune, phone, whatsapp, delivery_options, payment_options, category_id FK categories, user_id FK profiles, legacy_id, attributes jsonb, timestamps).
- Messaging: `conversations` (id, ad_id FK ads, timestamps); `conversation_participants` (conversation_id, user_id, cleared_at); `messages` (id, conversation_id, sender_id, recipient_id, content, media_*, is_read, created_at).
- Social: `favorites` (user_id, ad_id, created_at, id), `follows` (follower_id, following_id), `seller_reviews` (seller_id, buyer_id, ad_id, rating, comment).
- Other: `saved_searches`, `notifications`, `reports` (reported_by_id, ad_id, reported_user_id), `user_blocks`, `ad_views`, `delivery_companies`, `platform_settings`, `category_fields`, `phone_verifications`, `legacy_user_imports`.

Current account model: a single `account_type` column on `profiles` with CHECK individual|business. Ads are owned by `user_id`. There is no separate account entity, no multi-account, no type-specific data.

## 2. Proposed new schema (multi-account, data isolation)

### Identity layer (unchanged)
- `auth.users` + `profiles` stay as the person. Keep `account_type` for backward compat (deprecated later).

### Account layer (new)
- `accounts`
  - id uuid PK default gen_random_uuid()
  - owner_user_id uuid NOT NULL FK profiles(id) ON DELETE CASCADE
  - account_type text NOT NULL CHECK in ('individual','store','agency','service_provider')
  - display_name text NOT NULL
  - slug text UNIQUE
  - avatar text, cover_image text, bio text
  - wilaya text, commune text
  - phone text, whatsapp text
  - delivery_options text[] default '{}', payment_options text[] default '{}'
  - is_verified boolean default false
  - status user_status default 'ACTIVE'
  - onboarding_completed boolean default false
  - created_at, updated_at
  - Indexes: owner_user_id, account_type, slug.
- `account_members` (optional staff access)
  - id uuid PK
  - account_id uuid FK accounts(id) ON DELETE CASCADE
  - user_id uuid FK profiles(id) ON DELETE CASCADE
  - role text CHECK in ('owner','admin','member')
  - created_at
  - UNIQUE(account_id, user_id)

### Type-specific extension tables (1:1 with accounts)
- `individual_accounts` (account_id PK/FK accounts)
- `stores` (account_id PK/FK accounts, store_name, commercial_register, tax_id, business_sector, opening_hours jsonb, address, website, ...)
- `agencies` (account_id PK/FK accounts, agency_name, license_number, specialization, team_size int, service_areas text[], ...)
- `service_providers` (account_id PK/FK accounts, profession, skills text[], service_radius_km int, hourly_rate numeric, availability jsonb, portfolio_urls text[], ...)

Exact columns depend on the full requirements prompt (see open questions).

### Ownership migration on existing tables
- `ads`: add `account_id uuid REFERENCES accounts(id) ON DELETE CASCADE` (nullable during migration). Keep `user_id` for audit/back-compat. New code requires account_id.
- `follows`: add `account_id uuid REFERENCES accounts(id)` (the followed seller account). Keep following_id (user) nullable during migration.
- `seller_reviews`: add `seller_account_id uuid REFERENCES accounts(id)`. Keep seller_id nullable during migration.
- `conversations`: add `seller_account_id uuid REFERENCES accounts(id)` (nullable). Participants stay user-based in phase 1; account context stored on conversation.
- `notifications`: add `account_id uuid REFERENCES accounts(id)` (nullable) for account-scoped alerts.

## 3. Foreign keys (new)
- accounts.owner_user_id → profiles.id (CASCADE)
- account_members.account_id → accounts.id (CASCADE)
- account_members.user_id → profiles.id (CASCADE)
- individual_accounts.account_id → accounts.id (CASCADE)
- stores.account_id → accounts.id (CASCADE)
- agencies.account_id → accounts.id (CASCADE)
- service_providers.account_id → accounts.id (CASCADE)
- ads.account_id → accounts.id (CASCADE) (nullable phase 1)
- follows.account_id → accounts.id (SET NULL)
- seller_reviews.seller_account_id → accounts.id (SET NULL)
- conversations.seller_account_id → accounts.id (SET NULL)
- notifications.account_id → accounts.id (SET NULL)

## 4. RLS (initial)
Helper functions:
- `is_account_owner(_account_id uuid, _user_id uuid)` → exists in accounts where id=_account_id and owner_user_id=_user_id.
- `is_account_member(_account_id uuid, _user_id uuid)` → exists in account_members.

Policies:
- accounts: SELECT public for status='ACTIVE'; INSERT/UPDATE/DELETE only owner or admin; members SELECT.
- extension tables: SELECT follows account visibility; write only owner/admin member.
- ads: keep existing public read ACTIVE. INSERT requires account owned by current user (WITH CHECK is_account_owner(account_id, auth.uid()) or admin). UPDATE/DELETE owner or admin. Add account_id to ownership check.
- conversations/messages: keep participant-based; add account context column but no RLS change in phase 1.
- follows/seller_reviews: write by authenticated; read public for active accounts.

## 5. Migration plan (non-destructive)
Phase A (additive): create accounts, account_members, extension tables, helper functions, RLS. No data changes.
Phase B (backfill): for each profile create one default account:
  - account_type 'individual' or null → individual
  - 'business' → store (default)
  Set ads.account_id = owner's default account where null.
Phase C (tighten): after verification, set ads.account_id NOT NULL; update code paths (onboarding, ad create/edit, seller pages) to use account_id; update public_seller_profiles view/RPC to read from accounts.
Phase D (deprecate): keep profiles.account_type for compat; eventually drop after full migration.

No deletion of legacy data. legacy_user_imports untouched.

## 6. Open questions — resolved (Phase 2)

Answers received and applied in `supabase/multi_account_phase2.sql` and `supabase/multi_account_phase2_backfill.sql`:
- Store fields: store_name, commercial_register, tax_id, business_sector, opening_hours (jsonb), address, website.
- Agency fields: agency_name, license_number, specialization, team_size, service_areas (text[]), address, website.
- Service provider fields: profession, skills (text[]), service_radius_km, hourly_rate, availability (jsonb), portfolio_urls (text[]).
- One user may own multiple accounts of the same type (no unique on owner+type).
- Chat stays user-based; `conversations.seller_account_id` added for account context.
- Follows/reviews target accounts: `follows.account_id`, `seller_reviews.seller_account_id`.
- Slugs unique per account (nullable, UNIQUE allows multiple nulls).
- Verification mandatory for store/agency/service_provider via `account_verification_documents`; optional for individuals.
- No separate heavy table for individuals; `individual_accounts` minimal.

## 6. Open questions (need your big prompt)
- Exact fields per account type (store/agency/service provider).
- Can one user own multiple accounts of the same type?
- Is chat (messages) scoped per account or per user?
- Should follows/reviews target accounts or users?
- Naming/slugs and verification rules per type.
- Whether individuals keep a lightweight account row or reuse profile.
Please paste the big prompt so I can finalize exact columns and RLS before implementation.

```

```
