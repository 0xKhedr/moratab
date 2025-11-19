CREATE TABLE IF NOT EXISTS public.logs (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    holder      BIGINT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    subject     BIGINT[] NOT NULL,
    action      public.action NOT NULL,
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.logs FOR SELECT
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = subject[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, subject)::public.permits_authority >= 'sovereign'
);

CREATE OR REPLACE FUNCTION public.logs_tfn_update_timestamp()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.logs
        SET updated_at = CURRENT_TIMESTAMP
        FROM updating
        WHERE public.logs.id = updating.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.logs
REFERENCING OLD TABLE AS updating
FOR EACH STATEMENT
EXECUTE FUNCTION public.logs_tfn_update_timestamp();
