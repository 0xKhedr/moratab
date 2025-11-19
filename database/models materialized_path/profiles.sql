CREATE TABLE IF NOT EXISTS public.profiles (
    id          BIGINT DEFAULT nextval('public.id') PRIMARY KEY,
    "user"      UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    authority   public.profiles_authority NOT NULL DEFAULT 'default',
    is_public   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.profiles FOR SELECT
USING (
    is_public = TRUE
    OR ((SELECT auth.jwt()) ->> 'profile')::BIGINT = id
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, ARRAY[id])::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.profiles FOR INSERT
WITH CHECK (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = id
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.profiles FOR UPDATE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = id
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.profiles FOR DELETE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = id
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE OR REPLACE FUNCTION public.profiles_tfn_insert_complex()
    RETURNS TRIGGER
AS $$
    BEGIN
        INSERT INTO public.complexes (path, name)
        VALUES (ARRAY[NEW.id], 'root');

        RETURN NEW;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_insert_complex BEFORE INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.profiles_tfn_insert_complex();

CREATE OR REPLACE FUNCTION public.profiles_tfn_update_timestamp()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.profiles
        SET updated_at = CURRENT_TIMESTAMP
        FROM updating
        WHERE public.profiles.id = updating.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.profiles
REFERENCING OLD TABLE AS updating
FOR EACH STATEMENT
EXECUTE FUNCTION public.profiles_tfn_update_timestamp();

CREATE OR REPLACE FUNCTION public.profiles_tfn_delete_posterity()
    RETURNS TRIGGER
AS $$
    BEGIN
        DELETE FROM public.complexes
        USING deleting
        WHERE deleting.id = ANY(public.complexes.path);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_delete_posterity AFTER DELETE ON public.profiles
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.profiles_tfn_delete_posterity();
