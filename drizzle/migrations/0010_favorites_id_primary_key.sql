-- Give favorites its own id key, and keep one row per user and ad.
ALTER TABLE public.favorites
ADD COLUMN IF NOT EXISTS id uuid NOT NULL DEFAULT gen_random_uuid();

ALTER TABLE public.favorites DROP CONSTRAINT IF EXISTS favorites_pkey;
ALTER TABLE public.favorites ADD CONSTRAINT favorites_pkey PRIMARY KEY (id);

ALTER TABLE public.favorites DROP CONSTRAINT IF EXISTS favorites_user_id_ad_id_key;
ALTER TABLE public.favorites ADD CONSTRAINT favorites_user_id_ad_id_key UNIQUE (user_id, ad_id);
