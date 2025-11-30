CREATE TABLE IF NOT EXISTS public.units (
    id          UUID REFERENCES public.entities(id) ON UPDATE CASCADE ON DELETE CASCADE PRIMARY KEY, -- IMMUTABLE
    name        public.name NULL,
    number      INTEGER NULL,
    floor       INTEGER NULL,
    stake       public.fraction NOT NULL,
    purpose     public.purpose NULL,
    description public.paragraph NULL,
    is_public   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_at  TIMESTAMPTZ NULL, -- SYSTEM

    CHECK (name IS NOT NULL OR number IS NOT NULL)
);



--> Policies
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.units FOR SELECT
USING (
    is_public
    OR public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::UUID, id)::public.permits_authority >= 'default'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_insert ON public.units FOR INSERT
WITH CHECK (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::UUID, id)::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.units FOR UPDATE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::UUID, id)::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.units FOR DELETE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::UUID, id)::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);



--> Triggers
CREATE OR REPLACE TRIGGER t_insert_entity BEFORE INSERT ON public.units
FOR EACH ROW
EXECUTE FUNCTION public.tfn_insert_entity();

CREATE OR REPLACE TRIGGER t_update_metadata AFTER UPDATE ON public.units
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tfn_update_metadata();

CREATE OR REPLACE TRIGGER t_delete_entity AFTER DELETE ON public.units
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_delete_entity();
