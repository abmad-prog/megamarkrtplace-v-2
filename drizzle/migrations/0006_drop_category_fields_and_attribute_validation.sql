-- The specification fields now live in code: src/lib/category-fields.ts.
-- Drop the database copy and its validation trigger so the code catalog is the
-- only source of truth.
DROP TRIGGER IF EXISTS validate_ad_attributes ON public.ads;
DROP FUNCTION IF EXISTS public.validate_ad_attributes();
DROP TABLE IF EXISTS public.category_fields;
