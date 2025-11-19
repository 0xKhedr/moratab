CREATE TABLE IF NOT EXISTS public.permits (
    id          UUID REFERENCES public.entites(id) ON UPDATE CASCADE ON DELETE CASCADE PRIMARY KEY, -- IMMUTABLE
    holder      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE, -- IMMUTABLE
    subject     UUID NOT NULL REFERENCES public.entites(id) ON UPDATE CASCADE ON DELETE, -- IMMUTABLE
    authority   public.permits_authority NOT NULL DEFAULT 'default',
    is_active   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP -- SYSTEM
);



--> Policies
ALTER TABLE public.permits ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.permits FOR SELECT
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, subject)
    OR ((SELECT auth.jwt()) ->> 'profile')::UUID = holder
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_insert ON public.permits FOR INSERT
WITH CHECK (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, subject)
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.permits FOR UPDATE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, subject)
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.permits FOR DELETE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, subject)
    OR ((SELECT auth.jwt()) ->> 'profile')::UUID = holder
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);



--> Triggers
CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.permits
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tfn_update_timestamp();



--> Functions
CREATE OR REPLACE FUNCTION public.permits_fn_get_authority(profile UUID, entity UUID)
    RETURNS public.permits_authority
    STABLE
AS $$
    DECLARE
        authority   public.permits_authority;
    BEGIN
        SELECT public.permits.authority INTO authority
        FROM public.permits
        JOIN public.entities_fn_get_ancestry(entity) AS ancestry ON public.permits.subject = ancestry.id 
        WHERE public.permits.holder = profile AND public.permits.is_active
        LIMIT 1;

        RETURN authority;
    END;
$$ LANGUAGE plpgsql;
