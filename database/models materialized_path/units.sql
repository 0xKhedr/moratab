CREATE TABLE IF NOT EXISTS public.units (
    id          BIGINT DEFAULT nextval('public.id') PRIMARY KEY,
    path        BIGINT[] NOT NULL,
    name        VARCHAR(60) CHECK (char_length(name) >= 3),
    number      INTEGER,
    floor       INTEGER,
    stake       REAL NOT NULL DEFAULT 1 CHECK (stake BETWEEN 0 AND 1),
    purpose     public.purpose,
    description VARCHAR(1024),
    is_public   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (name IS NOT NULL OR number IS NOT NULL)
);

ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.units FOR SELECT
USING (
    is_public = TRUE
    OR ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.units FOR INSERT
WITH CHECK (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.units FOR UPDATE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.units FOR DELETE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
);

CREATE OR REPLACE FUNCTION public.units_tfn_update_posterity()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.contracts
        SET path[1:array_length(updated.path, 1)] = updated.path
        FROM updating JOIN updated ON updating.id = updated.id
        WHERE updating.path <> updated.path AND updating.id = ANY(public.contracts.path);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_posterity AFTER UPDATE ON public.units
REFERENCING OLD TABLE AS updating NEW TABLE AS updated
FOR EACH STATEMENT
EXECUTE FUNCTION public.units_tfn_update_posterity();

CREATE OR REPLACE TRIGGER t_update_scope AFTER UPDATE ON public.units
REFERENCING OLD TABLE AS updating NEW TABLE AS updated
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_update_scope();

CREATE OR REPLACE FUNCTION public.units_tfn_update_timestamp()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.units
        SET updated_at = CURRENT_TIMESTAMP
        FROM updating
        WHERE public.units.id = updating.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.units
REFERENCING OLD TABLE AS updating
FOR EACH STATEMENT
EXECUTE FUNCTION public.units_tfn_update_timestamp();

CREATE OR REPLACE FUNCTION public.units_tfn_delete_posterity()
    RETURNS TRIGGER
AS $$
    BEGIN
        DELETE FROM public.contracts
        USING deleting
        WHERE deleting.id = ANY(public.contracts.path);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_delete_posterity AFTER DELETE ON public.units
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.units_tfn_delete_posterity();

CREATE OR REPLACE TRIGGER t_delete_scope AFTER DELETE ON public.units
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_delete_scope();
