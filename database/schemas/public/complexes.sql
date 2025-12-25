CREATE TABLE IF NOT EXISTS public.complexes (
    id          UUID DEFAULT gen_random_uuid() PRIMARY KEY, -- IMMUTABLE
    folder      UUID NOT NULL,
    name        public.name NOT NULL,
    description public.paragraph NULL,
    location    POINT NULL,
    created_by  UUID NULL DEFAULT current_setting('request.jwt.claims.profile', true)::UUID REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- IMMUTABLE
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_by  UUID NULL REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- SYSTEM
    updated_at  TIMESTAMPTZ NULL, -- SYSTEM

    UNIQUE (folder, name)
);

REVOKE INSERT, UPDATE ON public.complexes FROM PUBLIC;
GRANT INSERT (folder, name, description, location), UPDATE (folder, name, description, location) ON public.complexes TO PUBLIC;



--> Policies
ALTER TABLE public.complexes ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.complexes FOR SELECT
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.complexes FOR INSERT
WITH CHECK (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.complexes FOR UPDATE
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.complexes FOR DELETE
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
);



--> Global Integrity Triggers
CREATE OR REPLACE TRIGGER tg_1_insert_entity AFTER INSERT ON public.complexes
FOR EACH ROW
EXECUTE FUNCTION public.tgfn_insert_entities();

CREATE OR REPLACE TRIGGER tg_1_update_metadata BEFORE UPDATE ON public.complexes
FOR EACH ROW
WHEN (OLD::VARCHAR IS DISTINCT FROM NEW::VARCHAR) -- Inconvenient
EXECUTE FUNCTION public.tgfn_update_metadata();

CREATE OR REPLACE TRIGGER tg_1_delete_entity AFTER DELETE ON public.complexes
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tgfn_delete_entities();



--> Local Integrity Triggers
CREATE OR REPLACE FUNCTION public.complexes_tgfn_insert_edges()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        INSERT INTO private.edges (entity, parent)
        VALUES (NEW.id, NEW.folder);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_2_insert_edges AFTER INSERT ON public.complexes
FOR EACH ROW
EXECUTE FUNCTION public.complexes_tgfn_insert_edges();

CREATE OR REPLACE FUNCTION public.complexes_tgfn_update_parents()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        IF NOT (
            private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), NEW.folder) OR
            public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), NEW.folder)::public.permits_authority >= 'sovereign'
        ) THEN
            RAISE EXCEPTION
            USING ERRCODE = 'insufficient_privilege';
        END IF;

        RETURN NEW;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_2_update_parents BEFORE UPDATE OF folder ON public.complexes
FOR EACH ROW
WHEN (OLD.folder IS DISTINCT FROM NEW.folder)
EXECUTE FUNCTION public.complexes_tgfn_update_parents();

CREATE OR REPLACE FUNCTION public.complexes_tgfn_update_edges()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        UPDATE private.edges
        SET parent = NEW.folder
        WHERE entity = NEW.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_1_update_edges AFTER UPDATE OF folder ON public.complexes
FOR EACH ROW
WHEN (OLD.folder IS DISTINCT FROM NEW.folder)
EXECUTE FUNCTION public.complexes_tgfn_update_edges();
