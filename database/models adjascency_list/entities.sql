CREATE TABLE IF NOT EXISTS public.entities (
    id          UUID DEFAULT gen_random_uuid() PRIMARY KEY, -- IMMUTABLE
    parent      UUID NULL REFERENCES public.entities(id) ON UPDATE CASCADE ON DELETE CASCADE CHECK (parent <> id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP -- SYSTEM
);



--> Policies
ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_delete ON public.entities FOR SELECT
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile')::UUID, id)
    OR public.permits_fn_get_authority((SELECT auth.jwt()) ->> 'profile', id)::public.permits_authority >= 'default'
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.entities FOR UPDATE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile', id)::UUID, id)
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
) WITH CHECK (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile', id)::UUID, id)
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_delete ON public.entities FOR DELETE
USING (
    public.entities_fn_is_ancestor(((SELECT auth.jwt()) ->> 'profile', id)::UUID, id)
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);



--> Triggers
CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.entities
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW) -- Compare against omission
EXECUTE FUNCTION public.tfn_update_timestamp();



--> Functions
CREATE OR REPLACE FUNCTION public.entities_fn_get_ancestry(leaf UUID)
    RETURNS TABLE (id UUID)
    STABLE
AS $$
    BEGIN
        RETURN QUERY
        WITH RECURSIVE ancestry AS (SELECT id, parent, 0 AS distance
                                    FROM public.entities
                                    WHERE id = leaf
                                    UNION ALL
                                    SELECT public.entities.id, public.entities.parent, ancestry.distance + 1
                                    FROM public.entities
                                    JOIN ancestry ON public.entities.id = ancestry.parent)
        SELECT id
        FROM ancestry
        ORDER BY distance;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.entities_fn_is_ancestor(ancestor UUID, leaf UUID)
    RETURNS BOOLEAN
    STABLE
AS $$
    BEGIN
        PERFORM 1
        FROM public.entities_fn_get_ancestry(leaf)
        WHERE id = ancestor;

        RETURN FOUND;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.entities_fn_get_posterity(root UUID)
    RETURNS TABLE (id UUID)
    STABLE
AS $$
    BEGIN
        RETURN QUERY
        WITH RECURSIVE posterity AS (SELECT id, parent, 0 AS distance
                                     FROM public.entities
                                     WHERE id = root
                                     UNION ALL
                                     SELECT public.entities.id, public.entities.parent
                                     FROM public.entities
                                     JOIN descendants ON public.entities.parent = descendants.id)
        SELECT id
        FROM descendants
        ORDER BY distance;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.entities_fn_is_descendant(descendant UUID, root UUID)
    RETURNS BOOLEAN
    STABLE
AS $$
    BEGIN
        PERFORM 1
        FROM public.entities_fn_get_posterity(root)
        WHERE id = descendant;

        RETURN FOUND;
    END;
$$ LANGUAGE plpgsql;
