CREATE TABLE IF NOT EXISTS public.permits (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    holder      BIGINT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    subject     BIGINT[] NOT NULL,
    authority   public.permits_authority NOT NULL DEFAULT 'default',
    is_active   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.permits ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.permits FOR SELECT
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = subject[1]
    OR ((SELECT auth.jwt()) ->> 'profile')::BIGINT = holder
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_insert ON public.permits FOR INSERT
WITH CHECK (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = subject[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.permits FOR UPDATE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = subject[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.permits FOR DELETE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = subject[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
);

CREATE OR REPLACE FUNCTION public.permits_tfn_update_timestamp()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.permits
        SET updated_at = CURRENT_TIMESTAMP
        FROM updating
        WHERE public.permits.id = updating.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.permits
REFERENCING OLD TABLE AS updating
FOR EACH STATEMENT
EXECUTE FUNCTION public.permits_tfn_update_timestamp();
