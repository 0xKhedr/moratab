CREATE SEQUENCE IF NOT EXISTS public.id;

DO $$
    BEGIN
        IF to_regtype('public.profiles_authority') IS NULL THEN
            CREATE TYPE public.profiles_authority AS ENUM ('absent', 'default', 'sovereign');
        END IF;
        IF to_regtype('public.permits_authority') IS NULL THEN
            CREATE TYPE public.permits_authority AS ENUM ('absent', 'default', 'sovereign');
        END IF;
        IF to_regtype('public.action') IS NULL THEN
            CREATE TYPE public.action AS ENUM ('select', 'insert', 'update', 'delete');
        END IF;
        IF to_regtype('public.purpose') IS NULL THEN
            CREATE TYPE public.purpose AS ENUM ('residential', 'medical', 'commercial', 'administrative');
        END IF;

        IF to_regtype('public.contracts_extra') IS NULL THEN
            CREATE TYPE public.contracts_extra AS (
                name        VARCHAR(30),
                amount      REAL
            );
        END IF;
        IF to_regtype('public.payments_extra') IS NULL THEN
            CREATE TYPE public.payments_extra AS (
                name    VARCHAR(30),
                amount  REAL
            );
        END IF;
    END
$$;

CREATE OR REPLACE FUNCTION cast_contracts_extra_to_payments_extra(source public.contracts_extra)
    RETURNS public.payments_extra
AS $$
    BEGIN
        RETURN (source.name, source.amount)::public.payments_extra;
    END;
$$ LANGUAGE plpgsql;

CREATE CAST (public.contracts_extra AS public.payments_extra)
WITH FUNCTION cast_contracts_extra_to_payments_extra(public.contracts_extra);

CREATE OR REPLACE FUNCTION public.tfn_update_scope()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE public.permits
        SET subject[1:array_length(updated.path, 1)] = updated.path
        FROM updating JOIN updated ON updating.id = updated.id
        WHERE updating.path <> updated.path AND updating.id = ANY(public.permits.subject); -- Column specific triggers reject transition tables, statement level triggers can't reference transition tables in WHEN

        UPDATE public.notifications
        SET subject[1:array_length(updated.path, 1)] = updated.path
        FROM updating JOIN updated ON updating.id = updated.id
        WHERE updating.path <> updated.path AND updating.id = ANY(public.notifications.subject);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.tfn_delete_scope()
    RETURNS TRIGGER
AS $$
    BEGIN
        DELETE FROM public.permits
        USING deleting
        WHERE deleting.id = ANY(public.permits.subject); -- Membership check instead of last element (parent) match to decrease statements from <descendants_depth> to 2 (1 + statement with nothing to delete + 0), try to replace ANY with a depth match

        DELETE FROM public.notifications
        USING deleting
        WHERE deleting.id = ANY(public.notifications.subject);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.profiles_fn_hook_authority(event JSONB)
    RETURNS JSONB
    SECURITY DEFINER
AS $$
  DECLARE
    profile     BIGINT;
    authority   public.profiles_authority;
  BEGIN
    SELECT id, authority INTO profile, authority
    FROM public.profiles
    WHERE "user" = (event ->> 'user_id')::UUID;

    IF NOT FOUND OR role < 'default' THEN
        RETURN event;
    END IF;

    event := jsonb_set(event, '{claims}', (event -> 'claims') || jsonb_build_object(
        'profile', profile,
        'authority', authority
    ));

    RETURN event;
  END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.permits_fn_get_authority(profile BIGINT, path BIGINT[])
    RETURNS public.permits_authority
AS $$
    DECLARE
        authority   public.permits_authority;
    BEGIN
        SELECT authority INTO authority
        FROM public.permits
        WHERE holder = profile AND subject <@ path AND is_active = TRUE -- Compare against an ownership check (depth limited) or a last element membership check or an intersection check (depth limited)
        ORDER BY array_length(subject, 1) DESC
        LIMIT 1;

        RETURN authority;
    END;
$$ LANGUAGE plpgsql;
