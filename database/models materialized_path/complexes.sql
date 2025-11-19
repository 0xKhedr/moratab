CREATE TABLE IF NOT EXISTS public.complexes (
    id          BIGINT DEFAULT nextval('public.id') PRIMARY KEY,
    path        BIGINT[] NOT NULL,
    name        VARCHAR(60) NOT NULL CHECK (char_length(name) >= 3),
    stake       REAL NOT NULL DEFAULT 1 CHECK (stake BETWEEN 0 AND 1),
    purpose     public.purpose,
    description VARCHAR(1024),
    location    POINT,
    is_public   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.complexes ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.complexes FOR SELECT
USING (
    is_public = TRUE
    OR ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.complexes FOR INSERT
WITH CHECK (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.complexes FOR UPDATE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.complexes FOR DELETE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
);

CREATE OR REPLACE FUNCTION public.complexes_tfn_update_posterity()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.complexes
        SET path[1:array_length(updated.path, 1)] = updated.path
        FROM updating JOIN updated ON updating.id = updated.id
        WHERE updating.path <> updated.path AND updating.id = ANY(public.complexes.path);

        UPDATE public.units
        SET path[1:array_length(updated.path, 1)] = updated.path
        FROM updating JOIN updated ON updating.id = updated.id
        WHERE updating.path <> updated.path AND updating.id = ANY(public.units.path);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_posterity AFTER UPDATE ON public.complexes
REFERENCING OLD TABLE AS updating NEW TABLE AS updated
FOR EACH STATEMENT
WHEN (pg_trigger_depth() = 0)
EXECUTE FUNCTION public.complexes_tfn_update_posterity();

CREATE OR REPLACE TRIGGER t_update_scope AFTER UPDATE ON public.complexes
REFERENCING OLD TABLE AS updating NEW TABLE AS updated
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_update_scope();

CREATE OR REPLACE FUNCTION public.complexes_tfn_update_timestamp()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.complexes
        SET updated_at = CURRENT_TIMESTAMP
        FROM updating
        WHERE public.complexes.id = updating.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.complexes
REFERENCING OLD TABLE AS updating
FOR EACH STATEMENT
EXECUTE FUNCTION public.complexes_tfn_update_timestamp();

CREATE OR REPLACE FUNCTION public.complexes_tfn_delete_posterity()
    RETURNS TRIGGER
AS $$
    BEGIN
        DELETE FROM public.complexes
        USING deleting
        WHERE deleting.id = ANY(public.complexes.path); -- Compare against fixed location match

        DELETE FROM public.units
        USING deleting
        WHERE deleting.id = ANY(public.units.path);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_delete_posterity AFTER DELETE ON public.complexes
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
WHEN (pg_trigger_depth() = 0) -- Infinite recursion otherwise, unsure if optimal
EXECUTE FUNCTION public.complexes_tfn_delete_posterity();

CREATE OR REPLACE TRIGGER t_delete_scope AFTER DELETE ON public.complexes
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_delete_scope();
