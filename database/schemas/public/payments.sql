CREATE TABLE IF NOT EXISTS public.payments (
    id              UUID DEFAULT gen_random_uuid() PRIMARY KEY, -- IMMUTABLE
    contract        UUID NOT NULL REFERENCES public.contracts(id) ON UPDATE CASCADE ON DELETE CASCADE,
    due_date        TIMESTAMPTZ NOT NULL,
    due_amount      REAL NOT NULL,
    actual_date     TIMESTAMPTZ NULL,
    actual_amount   REAL NULL,
    order_date      TIMESTAMPTZ NOT NULL,
    postponements   INTEGER NOT NULL DEFAULT 0,
    extras          public.payments_extra[] NULL,
    note            public.paragraph NULL,
    created_by      UUID NULL DEFAULT current_setting('request.jwt.claims.profile', true)::UUID REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- IMMUTABLE
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_by      UUID NULL REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- SYSTEM
    updated_at      TIMESTAMPTZ NULL -- SYSTEM
);

REVOKE INSERT, UPDATE ON public.payments FROM PUBLIC;
GRANT INSERT (contract, due_date, due_amount, actual_date, actual_amount, order_date, postponements, extras, note), UPDATE (contract, due_date, due_amount, actual_date, actual_amount, order_date, postponements, extras, note) ON public.payments TO PUBLIC;



--> Policies
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.payments FOR SELECT
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.payments FOR INSERT
WITH CHECK (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.payments FOR UPDATE
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.payments FOR DELETE
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
);



--> Global Integrity Triggers
CREATE OR REPLACE TRIGGER tg_1_insert_entity AFTER INSERT ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.tgfn_insert_entities();

CREATE OR REPLACE TRIGGER tg_1_update_metadata BEFORE UPDATE ON public.payments
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tgfn_update_metadata();

CREATE OR REPLACE TRIGGER tg_1_delete_entity AFTER DELETE ON public.payments
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tgfn_delete_entities();



--> Local Integrity Triggers
CREATE OR REPLACE FUNCTION public.payments_tgfn_insert_edges()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        INSERT INTO private.edges (entity, parent)
        VALUES (NEW.id, NEW.contract);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_2_insert_edges AFTER INSERT ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.payments_tgfn_insert_edges();

CREATE OR REPLACE FUNCTION public.payments_tgfn_update_parents()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        IF NOT (
            private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), NEW.contract) OR
            public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), NEW.contract)::public.permits_authority >= 'sovereign'
        ) THEN
            RAISE EXCEPTION
            USING ERRCODE = 'insufficient_privilege';
        END IF;

        RETURN NEW;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_2_update_parents BEFORE UPDATE OF contract ON public.payments
FOR EACH ROW
WHEN (OLD.contract IS DISTINCT FROM NEW.contract)
EXECUTE FUNCTION public.payments_tgfn_update_parents();

CREATE OR REPLACE FUNCTION public.payments_tgfn_update_edges()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        UPDATE private.edges
        SET parent = NEW.contract
        WHERE entity = NEW.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_1_update_edges AFTER UPDATE OF contract ON public.payments
FOR EACH ROW
WHEN (OLD.contract IS DISTINCT FROM NEW.contract)
EXECUTE FUNCTION public.payments_tgfn_update_edges();
