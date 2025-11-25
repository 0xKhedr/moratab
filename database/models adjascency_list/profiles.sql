CREATE TABLE IF NOT EXISTS public.profiles (
    id          UUID REFERENCES public.entites(id) ON UPDATE CASCADE ON DELETE CASCADE PRIMARY KEY, -- IMMUTABLE
    "user"      UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    authority   public.profiles_authority NOT NULL DEFAULT 'default', -- ADMIN
    is_public   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP -- SYSTEM
);



--> Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.profiles FOR SELECT
USING (
    is_public
    OR public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority((SELECT auth.jwt()) ->> 'profile', id)::public.permits_authority >= 'default'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_insert ON public.profiles FOR INSERT
WITH CHECK (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.profiles FOR UPDATE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.profiles FOR DELETE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);



--> Triggers
CREATE OR REPLACE TRIGGER t_insert_entity BEFORE INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.tfn_insert_entity();

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.profiles
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tfn_update_timestamp();

CREATE OR REPLACE TRIGGER t_delete_entity AFTER DELETE ON public.profiles
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_delete_entity();

CREATE OR REPLACE FUNCTION public.profiles_tfn_insert_complex()
    RETURNS TRIGGER
    SECURITY DEFINER
AS $$
    BEGIN
        INSERT INTO public.complexes (id, name)
        VALUES (NEW.id, 'root');

        RETURN NEW;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_insert_complex BEFORE INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.profiles_tfn_insert_complex();



--> Functions
CREATE OR REPLACE FUNCTION public.profiles_fn_hook_authority(event JSONB)
    RETURNS JSONB
    STABLE
AS $$
  DECLARE
    profile     UUID;
    authority   public.profiles_authority;
  BEGIN
    SELECT id, authority INTO profile, authority
    FROM public.profiles
    WHERE "user" = (event ->> 'user_id')::UUID;

    IF NOT FOUND OR role < 'default' THEN
        RETURN event;
    END IF;

    event := jsonb_set(event, '{claims}', (event -> 'claims') || jsonb_build_object(
        'profile', profile,
        'authority', authority
    ));

    RETURN event;
  END;
$$ LANGUAGE plpgsql;
