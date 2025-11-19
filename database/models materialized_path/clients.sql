CREATE TABLE IF NOT EXISTS public.clients (
    id          BIGINT DEFAULT nextval('public.id') PRIMARY KEY,
    path        BIGINT[] NOT NULL,
    name        VARCHAR(60) NOT NULL,
    phone       VARCHAR(30) CHECK (char_length(phone) >= 1 AND phone ~ '^\d*$'),
    is_public   BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.clients FOR SELECT
USING (
    is_public = TRUE
    OR ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.clients FOR INSERT
WITH CHECK (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.clients FOR UPDATE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.clients FOR DELETE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
);

CREATE OR REPLACE TRIGGER t_update_scope AFTER UPDATE ON public.clients
REFERENCING OLD TABLE AS updating NEW TABLE AS updated
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_update_scope();

CREATE OR REPLACE FUNCTION public.clients_tfn_update_timestamp()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.clients
        SET updated_at = CURRENT_TIMESTAMP
        FROM updating
        WHERE public.clients.id = updating.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.clients
REFERENCING OLD TABLE AS updating
FOR EACH STATEMENT
EXECUTE FUNCTION public.clients_tfn_update_timestamp();

CREATE OR REPLACE TRIGGER t_delete_scope AFTER DELETE ON public.clients
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_delete_scope();
