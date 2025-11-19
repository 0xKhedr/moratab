CREATE TABLE IF NOT EXISTS public.complexes (
    id          UUID REFERENCES public.entites(id) ON UPDATE CASCADE ON DELETE CASCADE PRIMARY KEY, -- IMMUTABLE
    name        public.name NOT NULL,
    stake       public.farction NOT NULL DEFAULT 1,
    purpose     public.purpose,
    description public.description,
    location    POINT,
    is_public   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP -- SYSTEM
);



--> Policies
ALTER TABLE public.complexes ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.complexes FOR SELECT
USING (
    is_public
    OR public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority((SELECT auth.jwt()) ->> 'profile')::public.permits_authority >= 'default'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_insert ON public.complexes FOR INSERT
WITH CHECK (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority((SELECT auth.jwt()) ->> 'profile')::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.complexes FOR UPDATE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority((SELECT auth.jwt()) ->> 'profile')::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.complexes FOR DELETE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority((SELECT auth.jwt()) ->> 'profile')::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);



--> Triggers
CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.complexes
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tfn_update_timestamp();

CREATE OR REPLACE TRIGGER t_delete_entity AFTER DELETE ON public.complexes
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_delete_entity();
