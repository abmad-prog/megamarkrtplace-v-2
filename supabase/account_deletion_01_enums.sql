-- MEGA Marketplace — Account deletion system, part 1 of 2.
-- Run this file FIRST in the Supabase SQL editor, then run
-- account_deletion_02_system.sql in a second run.
--
-- Why two files: PostgreSQL cannot use a new enum value in the same
-- transaction that adds it. Part 1 must commit first.

-- Account lifecycle: ACTIVE -> PENDING_DELETION -> DELETED (or back to ACTIVE).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'PENDING_DELETION'
      AND enumtypid = 'public.user_status'::regtype
  ) THEN
    ALTER TYPE public.user_status ADD VALUE 'PENDING_DELETION';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'DELETED'
      AND enumtypid = 'public.user_status'::regtype
  ) THEN
    ALTER TYPE public.user_status ADD VALUE 'DELETED';
  END IF;
END $$;

-- Dedicated notification type for account lifecycle events.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'ACCOUNT'
      AND enumtypid = 'public.notification_type'::regtype
  ) THEN
    ALTER TYPE public.notification_type ADD VALUE 'ACCOUNT';
  END IF;
END $$;
