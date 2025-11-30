CREATE TABLE IF NOT EXISTS public.transactions (
    id          UUID REFERENCES public.entities(id) ON UPDATE CASCADE ON DELETE CASCADE PRIMARY KEY, -- IMMUTABLE
    name        public.name NOT NULL,
    date        TIMESTAMPTZ NOT NULL,
    amount      REAL NOT NULL,
    method      public.transactions_method NULL,
    note        public.paragraph NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_at  TIMESTAMPTZ NULL -- SYSTEM
);

--> Policies
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.transactions FOR SELECT
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::UUID, id)::public.permits_authority >= 'default'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_insert ON public.transactions FOR INSERT
WITH CHECK (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::UUID, id)::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.transactions FOR UPDATE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::UUID, id)::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.transactions FOR DELETE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::UUID, id)::public.permits_authority >= 'sovereign'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);



--> Triggers
CREATE OR REPLACE TRIGGER t_insert_entity BEFORE INSERT ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.tfn_insert_entity();

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.transactions
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tfn_update_timestamp();

CREATE OR REPLACE TRIGGER t_delete_entity AFTER DELETE ON public.transactions
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tfn_delete_entity();
