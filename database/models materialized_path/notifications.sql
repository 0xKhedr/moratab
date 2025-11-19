CREATE TABLE IF NOT EXISTS public.notifications (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    subject     BIGINT[] NOT NULL,
    title       VARCHAR(60) NOT NULL,
    content     VARCHAR(1024) NOT NULL,
    is_read     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON public.notifications FOR SELECT
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = subject[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, subject)::public.permits_authority >= 'default'
);

CREATE POLICY plc_insert ON public.notifications FOR INSERT
WITH CHECK (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = subject[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, subject)::public.permits_authority >= 'sovereign'
);

CREATE POLICY plc_update ON public.notifications FOR UPDATE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = subject[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, subject)::public.permits_authority >= 'sovereign'
) WITH CHECK (TRUE);

CREATE POLICY plc_delete ON public.notifications FOR DELETE
USING (
    ((SELECT auth.jwt()) ->> 'profile')::BIGINT = subject[1]
    OR ((SELECT auth.jwt()) ->> 'authority')::public.profiles_authority >= 'sovereign'
    OR public.permits_fn_get_authority(((SELECT auth.jwt()) ->> 'profile')::BIGINT, subject)::public.permits_authority >= 'sovereign'
);

CREATE OR REPLACE FUNCTION public.notifications_tfn_update_timestamp()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.notifications
        SET updated_at = CURRENT_TIMESTAMP
        FROM updating
        WHERE public.notifications.id = updating.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON public.notifications
REFERENCING OLD TABLE AS updating
FOR EACH STATEMENT
EXECUTE FUNCTION public.notifications_tfn_update_timestamp();
