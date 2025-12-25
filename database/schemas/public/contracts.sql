CREATE TABLE IF NOT EXISTS public.contracts (
    id                  UUID DEFAULT gen_random_uuid() PRIMARY KEY, -- IMMUTABLE
    unit                UUID NOT NULL REFERENCES public.units(id) ON UPDATE CASCADE ON DELETE CASCADE,
    client              UUID NOT NULL REFERENCES public.clients(id) ON UPDATE CASCADE ON DELETE CASCADE,
    start_date          TIMESTAMPTZ NOT NULL,
    payment_date        TIMESTAMPTZ NOT NULL,
    end_date            TIMESTAMPTZ NOT NULL,
    payment_amount      REAL NOT NULL,
    payment_interval    INTERVAL NOT NULL,
    inflation_rate      public.fraction NULL,
    inflation_interval  INTERVAL NULL,
    taxation_rate       public.fraction NULL,
    extras              public.contracts_extra[] NULL,
    note                public.paragraph NULL,
    created_by          UUID NULL DEFAULT current_setting('request.jwt.claims.profile', true)::UUID REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- IMMUTABLE
    created_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_by          UUID NULL REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- SYSTEM
    updated_at          TIMESTAMPTZ NULL -- SYSTEM
);

REVOKE INSERT, UPDATE ON public.contracts FROM PUBLIC;
GRANT INSERT (unit, client, start_date, payment_date, end_date, payment_amount, payment_interval, inflation_interval, taxation_rate, extras, note), UPDATE (unit, client, start_date, payment_date, end_date, payment_amount, payment_interval, inflation_interval, taxation_rate, extras, note) ON public.contracts TO PUBLIC;



--> Policies
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.contracts FOR SELECT
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.contracts FOR INSERT
WITH CHECK (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.contracts FOR UPDATE
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.contracts FOR DELETE
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
);



--> Global Integrity Triggers
CREATE OR REPLACE TRIGGER tg_1_insert_entity AFTER INSERT ON public.contracts
FOR EACH ROW
EXECUTE FUNCTION public.tgfn_insert_entities();

CREATE OR REPLACE TRIGGER tg_1_update_metadata BEFORE UPDATE ON public.contracts
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tgfn_update_metadata();

CREATE OR REPLACE TRIGGER tg_1_delete_entity AFTER DELETE ON public.contracts
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tgfn_delete_entities();



--> Local Integrity Triggers
CREATE OR REPLACE FUNCTION public.contracts_tgfn_insert_edges()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        INSERT INTO private.edges (entity, parent)
        VALUES
            (NEW.id, NEW.unit),
            (NEW.id, NEW.client);
        
        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_2_insert_edges AFTER INSERT ON public.contracts
FOR EACH ROW
EXECUTE FUNCTION public.contracts_tgfn_insert_edges();

CREATE OR REPLACE FUNCTION public.contracts_tgfn_update_parents()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        IF OLD.unit IS DISTINCT FROM NEW.unit AND NOT (
            private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), NEW.unit) OR
            public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), NEW.unit)::public.permits_authority >= 'sovereign'
        ) THEN
            RAISE EXCEPTION
            USING ERRCODE = 'insufficient_privilege';
        END IF;

        IF OLD.client IS DISTINCT FROM NEW.client AND NOT (
            private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), NEW.client) OR
            public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), NEW.client)::public.permits_authority >= 'sovereign'
        ) THEN
            RAISE EXCEPTION
            USING ERRCODE = 'insufficient_privilege';
        END IF;

        RETURN NEW;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_2_update_parents BEFORE UPDATE OF unit, client ON public.contracts
FOR EACH ROW
WHEN ((OLD.unit, OLD.client) IS DISTINCT FROM (NEW.unit, NEW.client))
EXECUTE FUNCTION public.contracts_tgfn_update_parents();

CREATE OR REPLACE FUNCTION public.contracts_tgfn_update_edges()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        MERGE INTO private.edges
        USING (
            VALUES
                (NEW.unit),
                (NEW.client)
        ) AS updated (parent) ON private.edges.entity = NEW.id AND private.edges.parent = updated.parent
        WHEN NOT MATCHED BY SOURCE AND private.edges.entity = NEW.id THEN
            DELETE
        WHEN NOT MATCHED BY TARGET THEN
            INSERT (entity, parent)
            VALUES (NEW.id, updated.parent);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_1_update_edges AFTER UPDATE OF unit, client ON public.contracts
FOR EACH ROW
WHEN ((OLD.unit, OLD.client) IS DISTINCT FROM (NEW.unit, NEW.client))
EXECUTE FUNCTION public.contracts_tgfn_update_edges();



--> Business Triggers
CREATE OR REPLACE FUNCTION public.contracts_tgfn_insert_payments()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    DECLARE
        v_inflation_factor  REAL := COALESCE(NEW.inflation_rate, 0) + 1;
        v_inflation_cycle   FLOAT := COALESCE(EXTRACT(EPOCH FROM NEW.payment_interval) / EXTRACT(EPOCH FROM NULLIF(NEW.inflation_interval, INTERVAL '0')), 0);
        v_taxation_factor   REAL := COALESCE(NEW.taxation_rate, 0) + 1;
    BEGIN
        INSERT INTO public.payments (contract, due_date, due_amount, order_date, extras)
        SELECT
            NEW.id,
            NEW.payment_date + NEW.payment_interval * (ordinality - 1),
            NEW.payment_amount * v_inflation_factor ^ FLOOR(v_inflation_cycle * (ordinality - 1)) * v_taxation_factor,
            NEW.payment_date + NEW.payment_interval * (ordinality - 1),
            ARRAY(SELECT extra -- Investigate necessity
                  FROM unnest(NEW.extras) AS extra -- Benchmark against CTE
                  WHERE extra.interval % ordinality = 0)
        FROM generate_series(NEW.payment_date + NEW.payment_interval, NEW.end_date, NEW.payment_interval) WITH ORDINALITY;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_3_insert_payments AFTER INSERT ON public.contracts
FOR EACH ROW
WHEN (NEW.payment_interval IS DISTINCT FROM INTERVAL '0')
EXECUTE FUNCTION public.contracts_tgfn_insert_payments();
