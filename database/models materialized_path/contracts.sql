CREATE TABLE IF NOT EXISTS public.contracts (
    id                  BIGINT DEFAULT nextval('public.id') PRIMARY KEY,
    path                BIGINT[]NOT NULL,
    start_date          TIMESTAMPTZ(0) NOT NULL,
    end_date            TIMESTAMPTZ(0) NOT NULL,
    payment_amount      REAL NOT NULL,
    payment_interval    INTERVAL(0) NOT NULL,
    inflation_rate      REAL CHECK (inflation_rate BETWEEN 0 AND 1),
    inflation_interval  INTERVAL(0),
    taxation_rate       REAL CHECK (taxation_rate BETWEEN 0 AND 1),
    extras              public.contracts_extra[],
    stake               REAL NOT NULL DEFAULT 1 CHECK (stake BETWEEN 0 AND 1),
    purpose             public.purpose,
    note                VARCHAR(1024),
    is_public           BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.contracts FOR SELECT
USING (
    is_public = TRUE
    OR ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.contracts FOR INSERT
WITH CHECK (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.contracts FOR UPDATE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.contracts FOR DELETE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = path[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, path || id)::public.permits_authority >= 'sovereign'
);

CREATE OR REPLACE FUNCTION contracts_tfn_insert_payments()
    RETURNS TRIGGER
AS $$
    DECLARE
        path                BIGINT[] := NEW.path || NEW.id;
        inflation_factor    REAL := COALESCE(NEW.inflation_rate, 0) + 1;
        inflation_cycle     FLOAT := COALESCE(EXTRACT(EPOCH FROM NEW.payment_interval) / EXTRACT(EPOCH FROM NULLIF(NEW.inflation_interval, INTERVAL '0')), 0);
        taxation_factor     REAL := COALESCE(NEW.taxation_rate, 0) + 1;
    BEGIN
        INSERT INTO public.payments (path, due_date, due_amount, order_date, extras)
        SELECT
            path,
            NEW.start_date + NEW.payment_interval * (ordinality - 1),
            NEW.payment_amount * inflation_factor ^ FLOOR(inflation_cycle * (ordinality - 1)) * taxation_factor,
            NEW.start_date + NEW.payment_interval * (ordinality - 1),
            NEW.extras::public.payments_extra[] -- Temporary hack till fixation on extras attributes
        FROM generate_series(NEW.start_date + NEW.payment_interval, NEW.end_date, NEW.payment_interval) WITH ORDINALITY;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_insert_payments AFTER INSERT ON public.contracts
FOR EACH ROW
WHEN (NEW.payment_interval <> INTERVAL '0')
EXECUTE FUNCTION public.contracts_tfn_insert_payments();

CREATE OR REPLACE FUNCTION public.contracts_tfn_update_posterity()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.clients
        SET path[1:array_length(updated.path, 1)] = updated.path
        FROM updating JOIN updated ON updating.id = updated.id
        WHERE updating.path <> updated.path AND updating.id = ANY(public.clients.path);

        UPDATE public.payments
        SET path[1:array_length(updated.path, 1)] = updated.path
        FROM updating JOIN updated ON updating.id = updated.id
        WHERE updating.path <> updated.path AND updating.id = ANY(public.payments.path);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_posterity AFTER UPDATE ON public.contracts
REFERENCING OLD TABLE AS updating NEW TABLE AS updated
FOR EACH STATEMENT
EXECUTE FUNCTION public.contracts_tfn_update_posterity();

CREATE OR REPLACE TRIGGER t_update_scope AFTER UPDATE ON public.contracts
REFERENCING OLD TABLE AS updating NEW TABLE AS updated
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_update_scope();

CREATE OR REPLACE FUNCTION public.contracts_tfn_update_timestamp()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.contracts
        SET updated_at = CURRENT_TIMESTAMP
        FROM updating
        WHERE public.contracts.id = updating.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.contracts
REFERENCING OLD TABLE AS updating
FOR EACH STATEMENT
EXECUTE FUNCTION public.contracts_tfn_update_timestamp();

CREATE OR REPLACE FUNCTION public.contracts_tfn_delete_posterity()
    RETURNS TRIGGER
AS $$
    BEGIN
        DELETE FROM public.clients
        USING deleting
        WHERE deleting.id = ANY(public.clients.path);

        DELETE FROM public.payments
        USING deleting
        WHERE deleting.id = ANY(public.payments.path);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_delete_posterity AFTER DELETE ON public.contracts
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.contracts_tfn_delete_posterity();

CREATE OR REPLACE TRIGGER t_delete_scope AFTER DELETE ON public.contracts
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_delete_scope();
