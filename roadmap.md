# MEGA Marketplace — Upgrade Roadmap

## Current request — Listing and seller page redesign

- [ ] Compact listing gallery with full-screen viewer, zoom, sharing and favorites
- [ ] Public seller page with cover, identity, information and active listings
- [ ] Link both pages, preserve contact/report actions and dynamic delivery fees
- [ ] Run lint, tests and desktop/mobile browser checks

## Earlier requests (historical checklist, not part of this redesign)

- [ ] Resolve message recipients, favorite alerts, and one chat entry per peer with combined history
- [ ] Remove Brevo and add protected Super Admin contact inbox
- [ ] Add database-backed vehicle specifications to posting, editing, and listing details
- [ ] Run lint, focused tests, and signed-in browser verification

- [ ] Database migration: grant `super_admin` to `abdelmadjidalliche@gmail.com`, fix all RLS/security vulnerabilities (legacy claim, banned users, profile fields, reports, conversations, notifications, storage, RPC probing, public seller profiles view), create `delivery_companies` and `platform_settings` tables with default Algerian couriers
- [ ] Update `src/lib/auth.tsx` with `isSuperAdmin` and `isBanned` state
- [ ] Update `src/lib/marketplace.ts`, `src/components/AdForm.tsx`, `src/routes/search.tsx`, `src/routes/ads.$id.tsx`, `src/components/AdCard.tsx` to use dynamic `delivery_companies`, safe `public_seller_profiles`, and improved listing options
- [ ] Upgrade Admin & Super Admin Command Center (`/admin`, `/super-admin`, `/admin/delivery`, `/admin/settings`, `/admin/users` with verify/role management, `/admin/listings` with approve/reject/status/feature)
- [ ] Fix all strict ESLint/Oxlint errors (`bun run lint` clean) and verify tests (`bunx vitest run`)
- [ ] Verify security scan, build-errors.log, and live app flow in browser
