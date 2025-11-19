CREATE TABLE IF NOT EXISTS public.payments (
    id              BIGINT DEFAULT nextval('public.id') PRIMARY KEY,
    path            BIGINT[] NOT NULL,
    due_date        TIMESTAMPTZ(0) NOT NULL,
    due_amount      REAL NOT NULL,
    actual_date     TIMESTAMPTZ(0),
    actual_amount   REAL,
    order_date      TIMESTAMPTZ(0) NOT NULL,
    postponements   INTEGER NOT NULL DEFAULT 0,
    extras          public.payments_extra[],
    note            VARCHAR(1024),
    created_at      TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.payments FOR SELECT
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.payments FOR INSERT
WITH CHECK (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.payments FOR UPDATE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.payments FOR DELETE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
);

CREATE OR REPLACE TRIGGER t_update_scope AFTER UPDATE ON public.payments
REFERENCING OLD TABLE AS updating NEW TABLE AS updated
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_update_scope();

CREATE OR REPLACE FUNCTION public.payments_tfn_update_timestamp()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.payments
        SET updated_at = CURRENT_TIMESTAMP
        FROM updating
        WHERE public.payments.id = updating.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.payments
REFERENCING OLD TABLE AS updating
FOR EACH STATEMENT
EXECUTE FUNCTION public.payments_tfn_update_timestamp();

CREATE OR REPLACE TRIGGER t_delete_scope AFTER DELETE ON public.payments
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_delete_scope();
