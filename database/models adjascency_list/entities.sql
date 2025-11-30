CREATE TABLE IF NOT EXISTS public.entities (
    id          UUID DEFAULT gen_random_uuid() PRIMARY KEY, -- IMMUTABLE
    parent      UUID NULL REFERENCES public.entities(id) ON UPDATE CASCADE ON DELETE CASCADE CHECK (parent <> id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_at  TIMESTAMPTZ NULL -- SYSTEM
);



--> Policies
ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.entities FOR SELECT
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::UUID, id)::public.permits_authority >= 'default'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.entities FOR UPDATE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
) WITH CHECK (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);



--> Triggers
CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.entities
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW) -- Compare against omission
EXECUTE FUNCTION public.tfn_update_timestamp();
