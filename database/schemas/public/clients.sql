CREATE TABLE IF NOT EXISTS public.clients (
    id          UUID DEFAULT gen_random_uuid() PRIMARY KEY, -- IMMUTABLE
    profile     UUID NOT NULL REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE,
    name        public.name NOT NULL,
    phone       public.phone NULL,
    note        public.paragraph NULL,
    created_by  UUID NULL DEFAULT current_setting('request.jwt.claims.profile', true)::UUID REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- IMMUTABLE
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_by  UUID NULL REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- SYSTEM
    updated_at  TIMESTAMPTZ NULL, -- SYSTEM

    UNIQUE (profile, name)
);

REVOKE INSERT, UPDATE ON public.clients FROM PUBLIC;
GRANT INSERT (profile, name, phone, note), UPDATE (name, phone, note) ON public.clients TO PUBLIC;



--> Policies
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.clients FOR SELECT
USING (
    profile = (SELECT current_setting('request.jwt.claims.profile', true)::UUID) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.clients FOR INSERT
WITH CHECK (
    profile = (SELECT current_setting('request.jwt.claims.profile', true)::UUID) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.clients FOR UPDATE
USING (
    profile = (SELECT current_setting('request.jwt.claims.profile', true)::UUID) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.clients FOR DELETE
USING (
    profile = (SELECT current_setting('request.jwt.claims.profile', true)::UUID) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
);



--> Global Integrity Triggers
CREATE OR REPLACE TRIGGER tg_1_insert_entity AFTER INSERT ON public.clients
FOR EACH ROW
EXECUTE FUNCTION public.tgfn_insert_entities();

CREATE OR REPLACE TRIGGER tg_1_update_metadata BEFORE UPDATE ON public.clients
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tgfn_update_metadata();

CREATE OR REPLACE TRIGGER tg_1_delete_entity AFTER DELETE ON public.clients
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tgfn_delete_entities();



--> Local Integrity Triggers
CREATE OR REPLACE FUNCTION public.clients_tgfn_insert_edges()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        INSERT INTO private.edges (entity, parent)
        VALUES (NEW.id, NEW.profile);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;
