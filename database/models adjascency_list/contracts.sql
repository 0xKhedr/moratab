CREATE TABLE IF NOT EXISTS public.contracts (
    id                  UUID REFERENCES public.entites(id) ON UPDATE CASCADE ON DELETE CASCADE PRIMARY KEY, -- IMMUTABLE
    start_date          TIMESTAMPTZ NOT NULL,
    end_date            TIMESTAMPTZ NOT NULL,
    payment_amount      REAL NOT NULL,
    payment_interval    INTERVAL NOT NULL,
    inflation_rate      public.fraction NULL,
    inflation_interval  INTERVAL NULL,
    taxation_rate       public.fraction NULL,
    extras              public.contracts_extra[] NULL,
    stake               public.fraction NOT NULL,
    purpose             public.purpose NULL,
    note                public.paragraph NULL,
    is_public           BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP -- SYSTEM
);



--> Policies
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.contracts FOR SELECT
USING (
    is_public
    OR public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority((SELECT auth.jwt()) ->> 'profile', id)::public.permits_authority >= 'default'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_insert ON public.contracts FOR INSERT
WITH CHECK (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority((SELECT auth.jwt()) ->> 'profile', id)::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.contracts FOR UPDATE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority((SELECT auth.jwt()) ->> 'profile', id)::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.contracts FOR DELETE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority((SELECT auth.jwt()) ->> 'profile', id)::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);



--> Triggers
CREATE OR REPLACE TRIGGER t_insert_entity BEFORE INSERT ON public.contracts
FOR EACH ROW
EXECUTE FUNCTION public.tfn_insert_entity();

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.contracts
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tfn_update_timestamp();

CREATE OR REPLACE TRIGGER t_delete_entity AFTER DELETE ON public.contracts
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_delete_entity();

CREATE OR REPLACE FUNCTION contracts_tfn_insert_payments()
    RETURNS TRIGGER
    SECURITY DEFINER
AS $$
    DECLARE
        inflation_factor    REAL := COALESCE(NEW.inflation_rate, 0) + 1;
        inflation_cycle     FLOAT := COALESCE(EXTRACT(EPOCH FROM NEW.payment_interval) / EXTRACT(EPOCH FROM NULLIF(NEW.inflation_interval, INTERVAL '0')), 0);
        taxation_factor     REAL := COALESCE(NEW.taxation_rate, 0) + 1;
    BEGIN
        WITH extras AS (SELECT extra
                        FROM UNNEST(NEW.extras) AS extra)
        INSERT INTO public.payments (id, date, amount, extras)
        SELECT
            NEW.id,
            ARRAY[NEW.start_date + NEW.payment_interval * (ordinality - 1)],
            NEW.payment_amount * inflation_factor ^ FLOOR(inflation_cycle * (ordinality - 1)) * taxation_factor,
            (SELECT ARRAY_AGG((extra.name, extra.amount))
             FROM extras
             WHERE extra.interval % ordinality = 0)
        FROM generate_series(NEW.start_date + NEW.payment_interval, NEW.end_date, NEW.payment_interval) WITH ORDINALITY;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_insert_payments AFTER INSERT ON public.contracts
FOR EACH ROW
WHEN (NEW.payment_interval <> INTERVAL '0')
EXECUTE FUNCTION public.contracts_tfn_insert_payments();
