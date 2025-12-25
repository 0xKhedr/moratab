CREATE TABLE IF NOT EXISTS public.units (
    id          UUID DEFAULT gen_random_uuid() PRIMARY KEY, -- IMMUTABLE
    folder      UUID NOT NULL,
    name        public.name NULL,
    number      INTEGER NULL,
    floor       INTEGER NULL,
    description public.paragraph NULL,
    created_by  UUID NULL DEFAULT current_setting('request.jwt.claims.profile', true)::UUID REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- IMMUTABLE
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_by  UUID NULL REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- SYSTEM
    updated_at  TIMESTAMPTZ NULL, -- SYSTEM

    UNIQUE (folder, name, number),
    CHECK (name IS NOT NULL OR number IS NOT NULL)
);

REVOKE INSERT, UPDATE ON public.units FROM PUBLIC;
GRANT INSERT (folder, name, number, floor, description), UPDATE (folder, name, number, floor, description) ON public.units TO PUBLIC;



--> Policies
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.units FOR SELECT
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.units FOR INSERT
WITH CHECK (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.units FOR UPDATE
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.units FOR DELETE
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'sovereign'
);



--> Global Triggers
CREATE OR REPLACE TRIGGER tg_1_insert_entity AFTER INSERT ON public.units
FOR EACH ROW
EXECUTE FUNCTION public.tgfn_insert_entities();

CREATE OR REPLACE TRIGGER tg_1_update_metadata BEFORE UPDATE ON public.units
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tgfn_update_metadata();

CREATE OR REPLACE TRIGGER tg_1_delete_entity AFTER DELETE ON public.units
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tgfn_delete_entities();



--> Local Integrity Triggers
CREATE OR REPLACE FUNCTION public.units_tgfn_insert_edges()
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

CREATE OR REPLACE TRIGGER tg_2_insert_edges AFTER INSERT ON public.units
FOR EACH ROW
EXECUTE FUNCTION public.units_tgfn_insert_edges();

CREATE OR REPLACE FUNCTION public.units_tgfn_update_parents()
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

CREATE OR REPLACE TRIGGER tg_2_update_parents BEFORE UPDATE OF folder ON public.units
FOR EACH ROW
WHEN (OLD.folder IS DISTINCT FROM NEW.folder)
EXECUTE FUNCTION public.units_tgfn_update_parents();

CREATE OR REPLACE FUNCTION public.units_tgfn_update_edges()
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

CREATE OR REPLACE TRIGGER tg_1_update_edges AFTER UPDATE OF folder ON public.units
FOR EACH ROW
WHEN (OLD.folder IS DISTINCT FROM NEW.folder)
EXECUTE FUNCTION public.units_tgfn_update_edges();
