CREATE TABLE IF NOT EXISTS public.profiles (
    id          UUID DEFAULT gen_random_uuid() PRIMARY KEY, -- IMMUTABLE
    "user"      UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON UPDATE CASCADE ON DELETE CASCADE, -- IMMUTABLE
    name        public.name NOT NULL,
    created_by  UUID NULL DEFAULT current_setting('request.jwt.claims.profile', true)::UUID REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- IMMUTABLE
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, -- IMMUTABLE
    updated_by  UUID NULL REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE NO ACTION, -- SYSTEM
    updated_at  TIMESTAMPTZ NULL -- SYSTEM
);

REVOKE INSERT, UPDATE ON public.profiles FROM PUBLIC;
GRANT INSERT ("user", name), UPDATE (name) ON public.profiles TO PUBLIC;



--> Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.profiles FOR SELECT
USING (
    id = (SELECT current_setting('request.jwt.claims.profile', true)::UUID) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.profiles FOR INSERT
WITH CHECK (
    "user" = (SELECT current_setting('request.jwt.claims.profile', true)::UUID)
);

CREATE POLICY plc_update ON public.profiles FOR UPDATE
USING (
    id = (SELECT current_setting('request.jwt.claims.profile', true)::UUID) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'absolute'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.profiles FOR DELETE
USING (
    id = (SELECT current_setting('request.jwt.claims.profile', true)::UUID)
);



--> Global Integrity Triggers
CREATE OR REPLACE TRIGGER tg_1_insert_entity AFTER INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.tgfn_insert_entities();

CREATE OR REPLACE TRIGGER tg_1_update_metadata BEFORE UPDATE ON public.profiles
FOR EACH ROW
WHEN (OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION public.tgfn_update_metadata();

CREATE OR REPLACE TRIGGER tg_1_delete_entity AFTER DELETE ON public.profiles
REFERENCING OLD TABLE AS deleting
FOR EACH STATEMENT
EXECUTE FUNCTION public.tgfn_delete_entities();
