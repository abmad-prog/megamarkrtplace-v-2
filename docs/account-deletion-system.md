# MEGA Marketplace — Account deletion & recovery system

This document explains the production account deletion system: database,
server functions, scheduled job, screens, admin tools and limits.

The previous placeholder (`docs/account-deletion.sql`, status `DELETED` set
immediately) was removed. It is replaced by the system below.

---

## 1. Account lifecycle

`public.user_status`:

| Status              | Meaning                                                    |
| ------------------- | ---------------------------------------------------------- |
| `ACTIVE`            | Normal access.                                             |
| `PENDING_DELETION`  | Disabled. Login shows the pending-deletion screen.         |
| `DELETED`           | Grace period ended. Personal data removed. No recovery.    |
| `BANNED`, `PENDING` | Existing moderation statuses, unchanged.                   |

Rules:

* The account status and the deletion dates are server-managed. A trigger
  (`protect_account_deletion_fields`) rejects client writes to
  `profiles.status`, `deletion_requested_at`, `scheduled_deletion_at` and
  `deletion_completed_at`. Admins can still ban/unban an `ACTIVE` account.
* `public_seller_profiles` only lists `ACTIVE` profiles, so a pending account
  is never shown as an active seller.
* Existing policies use `is_active_user(auth.uid())`, which requires
  `ACTIVE`. A pending account therefore cannot post ads, send messages or
  change business data through the API.

## 2. Database objects

Run in this order in the Supabase SQL editor, each in its own run:

1. `supabase/account_deletion_01_enums.sql` — adds `PENDING_DELETION`,
   `DELETED` and the `ACCOUNT` notification type. Must commit before part 2.
2. `supabase/account_deletion_02_system.sql` — columns, tables, RPCs, RLS,
   trigger, view and the optional `pg_cron` snippet.

Objects:

* `account_deletion_requests` — one row per request: `id`, `user_id`,
  `account_type`, `reason`, `status` (`PENDING`, `PROCESSING`, `COMPLETED`,
  `FAILED`, `CANCELLED`), `requested_at`, `scheduled_deletion_at`,
  `completed_at`, `cancelled_at`, `failure_reason`, `attempts`,
  `last_attempt_at`, `deleted_account_ids`.
  * A partial unique index allows only one open request per user.
  * RLS: a user reads their own rows, admins read all. No write policy:
    only the functions write.
* `account_deletion_audit_log` — minimal trail: request, user, actor, action
  (`REQUESTED`, `CANCELLED`, `COMPLETED`, `FAILED`, `ADMIN_RETRY`), details.
  Admins can read it.
* `profiles.deletion_requested_at`, `scheduled_deletion_at`,
  `deletion_completed_at`.
* `ads.deactivated_by_deletion` — lets recovery restore only the ads that the
  deletion froze.
* `accounts.closed_by_owner_deletion` — same idea for a closed business.

## 3. Request deletion

Client: Settings → Security & Privacy → Delete account.

Steps: explanation, optional reason (≤ 500 chars), 30-day warning, checkbox,
password verification (`signInWithPassword`), final confirmation.

Then the client calls `request_account_deletion(p_reason)`:

1. Requires `auth.uid()`, locks the user row (`pg_advisory_xact_lock`).
2. Rejects a deleted account; returns the existing open request if the user
   already asked (safe retries).
3. Business rules for each `ACTIVE` account the user owns:
   * another `admin`/`owner` member exists → ownership moves to that member,
     the business stays active;
   * other members exist but none is admin → raises
     `OWNERSHIP_TRANSFER_REQUIRED:<name>`; nothing changes;
   * no other member → the account is closed (`PENDING_DELETION`,
     `closed_by_owner_deletion = true`).
   * Memberships of the leaving user are removed, including memberships in
     businesses owned by other people. Those businesses are never deleted.
4. Deactivates the user's `ACTIVE`/`PENDING` ads and the ads of closed
   accounts, and marks them `deactivated_by_deletion`.
5. Sets the profile to `PENDING_DELETION`,
   `deletion_requested_at = now()`,
   `scheduled_deletion_at = now() + 30 days`.
6. Inserts the request row and an `ACCOUNT` notification.
7. Deletes `auth.sessions` rows (all devices are signed out) and writes the
   audit row.

The 30-day count starts only after password verification and the final
button press inside this function.

Return value: `{ request_id, scheduled_deletion_at, already_pending }`.

## 4. Login while pending

* `login.tsx` checks the profile status after a successful password login.
  * `PENDING_DELETION` → `/account/deletion-pending`.
  * `DELETED` → signs out, shows `/account/deleted`.
* The `_authenticated` layout also redirects a pending session, so protected
  pages are not reachable by URL.
* `/account/deletion-pending` shows the server deletion date, the remaining
  days from that date, a progress bar, the request id, a recovery button, a
  support link and sign out. It does not use marketplace data.
* OAuth logins pass through `AuthProvider`, which signs out a `DELETED`
  account and redirects; the `_authenticated` guard covers pending accounts.

## 5. Recovery (cancel deletion)

`cancel_account_deletion()`:

1. Requires `auth.uid()`, locks the user row and the open request row.
2. Rejects `DELETED`, `PROCESSING`, and a deadline that has passed
   (`now() > scheduled_deletion_at`). The check uses server time only.
3. Marks the request `CANCELLED`.
4. Sets the profile back to `ACTIVE` and clears both dates.
5. Restores only ads marked `deactivated_by_deletion`.
6. Restores closed business accounts owned by the user and re-adds the owner
   membership.
7. Sends an `ACCOUNT` notification and writes an audit row.

A user can only restore their own account: the function uses `auth.uid()`.
The client also re-checks the password before calling it.

## 6. Permanent deletion (after 30 days)

Two parts:

* `public.process_pending_deletions(p_limit)` — SQL, `SECURITY DEFINER`,
  executable by `service_role` only.
  * Selects due `PENDING` rows with `FOR UPDATE SKIP LOCKED`.
  * Marks `PROCESSING`, increments `attempts`, revalidates the profile status
    and the deadline right before deleting.
  * If recovery won the race, the request becomes `CANCELLED` and no data is
    removed.
  * Deletes ads, favorites, saved searches, blocks, follows, phone
    verifications, ad views, notifications, roles, memberships, KYC documents.
  * Deletes chat media (not the messages), clears review comments, clears
    `invoices.created_by`.
  * Keeps a tombstone profile (`Compte supprimé`, invalid email, no personal
    fields) so other users' conversations, reviews and legal records stay
    consistent.
  * Replaces the auth password with an invalid value, bans the auth user,
    deletes sessions and refresh tokens. No login or password reset can work.
  * Marks the request `COMPLETED` and writes audit rows. On any error the
    request becomes `FAILED` with `failure_reason`, and the next run can retry.
  * Is idempotent: row locks, status checks and `WHERE status = 'PENDING'`
    prevent double work.
* `supabase/functions/account-deletion-cron` — Deno Edge Function.
  * Requires the `x-cron-secret` header (`CRON_SECRET` secret).
  * Calls the RPC with the service role.
  * Removes the returned files from `marketplace-media` and
    `verification-docs` with `storage.remove`.

Schedule it with `pg_cron` + `pg_net` (snippet at the end of part 2) or with
the Supabase scheduled functions UI. Never use a browser timer.

### Deploy the functions

```bash
supabase functions deploy account-deletion
supabase functions deploy account-deletion-cron --no-verify-jwt
supabase secrets set CRON_SECRET=<long random string>
```

Then schedule the cron URL with the same secret. The user API
(`account-deletion`) is optional for the web app: the screens call the RPCs
directly, which are server-side and protected by `auth.uid()`.

## 7. Data policy

| Data | Action at permanent deletion |
| --- | --- |
| Profile fields, avatar, cover, phone, bio, location | Cleared |
| Email, auth identity | Invalid email + invalid password hash + ban + session revoke |
| Ads and ad images | Deleted (images also from storage) |
| Chat messages | Kept for other participants; personal media removed; identity hidden by tombstone |
| Reviews | Rating kept, comment cleared |
| Favorites, saved searches, blocks, follows, notifications, ad views | Deleted |
| Invoices, business records | Kept; `created_by` cleared; no personal identifiers |
| Business account with no other member | Hidden and anonymized, not hard-deleted, to protect financial records |
| Business account with other members | Ownership transferred earlier, business untouched |
| KYC documents | Rows and storage files deleted |

## 8. Admin dashboard

`/admin/account-deletions` (Admin → Deletion requests):

* Table: user, account type, request date, scheduled date, days left,
  processing status, reason, failure, attempts, request id.
* Filters: All, Pending, Scheduled for deletion (due now), Completed, Failed.
* Retry a failed job: `retry_account_deletion(id)` (admins only, audited).
  It sets the request back to `PENDING` with `scheduled_deletion_at = now()`.
* Admins cannot force deletion or recovery outside these functions.

## 9. Notifications

Uses the existing `notifications` table with the new `ACCOUNT` type:

* deletion requested,
* account restored,
* permanent deletion completed (inserted before the profile anonymization;
  it is removed with the rest of the personal notifications, so the final
  email/notification is best-effort).

Email sending is not part of the current stack; the app shows in-app
notifications. A reminder during the grace period can be added as another
cron job when an email provider is connected.

## 10. Tests

Automated: `src/test/account-deletion.test.ts` (30-day math, deadline
recovery rules, reason validation). Run `npm test`.

Manual QA checklist on a test project after running the SQL:

1. Active user requests deletion → profile `PENDING_DELETION`, request row,
   ads hidden, sessions cleared.
2. Login during the grace period → pending screen, not the marketplace.
3. Recovery with the right password → `ACTIVE`, ads back, request cancelled.
4. Recovery with a wrong password → blocked client-side.
5. Recovery after changing `scheduled_deletion_at` to the past (SQL editor) →
   `DELETION_DEADLINE_PASSED`.
6. Call `request_account_deletion()` twice → same request, no duplicate.
7. Client tries `update profiles set status = 'ACTIVE'` while pending →
   trigger error.
8. Store owner with another admin → ownership transferred, business active.
9. Store owner alone with members but no admin → `OWNERSHIP_TRANSFER_REQUIRED`.
10. Employee (member, not owner) deletes account → business and other
    members untouched.
11. Run `process_pending_deletions()` before the deadline → nothing deleted.
12. Run it twice after the deadline → first completes, second does nothing.
13. Insert an invalid `failure_reason` scenario (e.g. temporarily rename a
    table) → request `FAILED`, fix, admin retry, then completes.
14. Verify invoices remain and `auth.users` cannot log in after deletion.
15. Non-admin cannot select another user's request (RLS).
16. Non-admin cannot execute `process_pending_deletions` (permission denied).

## 11. Extras (part 3)

Run `supabase/account_deletion_03_extras.sql` after part 2, in its own run.
It adds these features.

### Legal hold

Admins can put a hold on a request with a reason. The purge skips held rows;
the row stays `PENDING`. Release the hold to let deletion continue.

### Data export

Settings has “Download my data”. It calls `export_my_account_data()` and saves
a JSON file: profile, ads, sent messages, reviews, favorites, follows, invoices,
businesses and deletion requests.

### Admin panel

* Search by email, name or request id.
* CSV export of the current view.
* Legal hold button on pending and failed rows.

### Scheduled jobs

One daily job handles the purge:

```sql
SELECT cron.schedule(
  'mega-account-deletion',
  '15 2 * * *',
  $cron$ SELECT public.process_pending_deletions(200); $cron$
);
```

## 12. Known limits

* The tombstone profile is a deliberate trade-off: it preserves other users'
  chats and legal records. It contains no personal data.
* The `account-deletion` Edge Function is provided for mobile/API clients; the
  web UI calls the same RPCs directly.
* Until the SQL files are run, the new screens and settings section will
  return errors from the missing tables/columns.
