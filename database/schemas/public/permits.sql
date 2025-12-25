CREATE TABLE IF NOT EXISTS public.permits (
    id          UUID DEFAULT gen_random_uuid() PRIMARY KEY, -- IMMUTABLE
    entity      UUID NOT NULL REFERENCES private.entities(id) ON UPDATE CASCADE ON DELETE CASCADE, -- IMMUTABLE
    profile     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE, -- IMMUTABLE
    authority   public.permits_authority NULL DEFAULT 'default',
    is_active   BOOLEAN NOT NULL DEFAULT FALSE,
    created_by  UUID NULL DEFAULT current_setting('request.jwt.claims.profile', true)::UUID REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- IMMUTABLE
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_by  UUID NULL REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- SYSTEM
    updated_at  TIMESTAMPTZ NULL, -- SYSTEM

    UNIQUE (profile, entity)
);

REVOKE INSERT, UPDATE ON public.permits FROM PUBLIC;
GRANT INSERT (entity, profile, authority), UPDATE (authority) ON public.permits TO PUBLIC;



--> Policies
ALTER TABLE public.permits ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.permits FOR SELECT
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), entity) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), entity)::public.permits_authority >= 'absolute' OR
    profile = (SELECT current_setting('request.jwt.claims.profile', true)::UUID)
);

CREATE POLICY plc_insert ON public.permits FOR INSERT
WITH CHECK (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), entity) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), entity)::public.permits_authority >= 'absolute'
);

CREATE POLICY plc_update ON public.permits FOR UPDATE
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), entity) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), entity)::public.permits_authority >= 'absolute'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.permits FOR DELETE
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), entity) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), entity)::public.permits_authority >= 'absolute' OR
    profile = (SELECT current_setting('request.jwt.claims.profile', true)::UUID)
);



--> Global Integrity Triggers
CREATE OR REPLACE TRIGGER tg_1_update_metadata BEFORE UPDATE ON public.permits
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tgfn_update_metadata();



--> Business Triggers
CREATE OR REPLACE FUNCTION public.permits_tgfn_insert_update_permits()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        DELETE FROM public.permits
        USING private.fn_get_posterity(NEW.entity) AS posterity
        WHERE public.permits.entity = posterity.id AND public.permits.authority IS NULL;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tg_1_insert_update_permits AFTER INSERT OR UPDATE OF authority ON public.permits
FOR EACH ROW
WHEN (NEW.authority IS NULL)
EXECUTE FUNCTION public.permits_tgfn_insert_update_permits();
