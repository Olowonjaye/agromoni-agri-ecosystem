-- Phase 2: extended role profiles.
-- Adds a single flexible `details` jsonb column to profiles so each role can
-- persist extra profile fields (community, office, operating locations, capacity,
-- etc.) without a table per role. Existing profiles row-level security policies
-- already cover this column (owner update, authenticated read), so no policy
-- changes are required here.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS details jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.profiles.details IS
  'Role-specific extended profile fields persisted from the dashboard profile tabs (Phase 2).';
