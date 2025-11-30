--> Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;



--> Domains
CREATE DOMAIN public.name AS VARCHAR(60) CHECK (char_length(value) >= 3);
CREATE DOMAIN public.phone AS VARCHAR(30) CHECK (char_length(value) >= 1 AND value ~ '^\d*$');
CREATE DOMAIN public.paragraph AS VARCHAR(1024);
CREATE DOMAIN public.fraction AS REAL CHECK (value BETWEEN 0 AND 1);



--> Enumerated Types
CREATE TYPE public.purpose AS ENUM ('residential', 'medical', 'commercial', 'administrative');
CREATE TYPE public.profiles_authority AS ENUM ('absent', 'default', 'sovereign');
CREATE TYPE public.permits_authority AS ENUM ('absent', 'default', 'sovereign');
CREATE TYPE public.transactions_method AS ENUM ('check', 'deposit', 'general journal');



--> Composite Types
CREATE TYPE public.contracts_extra AS (
    name        public.name, -- NOT NULL UNIQUE
    amount      REAL, -- NOT NULL
    interval    INTEGER -- NOT NULL DEFAULT 1
);

CREATE TYPE public.payments_extra AS (
    name            public.name, -- NOT NULL UNIQUE
    due_amount      REAL, -- NOT NULL
    actual_amount   REAL, -- NULL
    note            public.paragraph -- NULL
);



--> Triggers
CREATE OR REPLACE FUNCTION public.tfn_insert_entity()
    RETURNS TRIGGER
    SECURITY DEFINER
AS $$
    BEGIN
        INSERT INTO public.entities (parent)
        VALUES (NEW.id)
        RETURNING id INTO NEW.id;

        RETURN NEW;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.tfn_update_timestamp()
    RETURNS TRIGGER
    SECURITY DEFINER
AS $$
    BEGIN
        NEW.updated_at := CURRENT_TIMESTAMP;

        RETURN NEW;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.tfn_delete_entity()
    RETURNS TRIGGER
    SECURITY DEFINER
AS $$
    BEGIN
        DELETE FROM public.entities
        USING deleting
        WHERE public.entities.id = deleting.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;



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
        SELECT id, distance
        FROM ancestry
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
        SELECT id, distance
        FROM descendants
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

CREATE OR REPLACE FUNCTION public.profiles_fn_hook_authority(event JSONB)
    RETURNS JSONB
    STABLE
AS $$
  DECLARE
    profile     UUID;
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

CREATE OR REPLACE FUNCTION public.permits_fn_get_authority(profile UUID, entity UUID)
    RETURNS public.permits_authority
    STABLE
AS $$
    DECLARE
        authority   public.permits_authority;
    BEGIN
        SELECT public.permits.authority INTO authority
        FROM public.permits
        JOIN public.entities_fn_get_ancestry(entity) AS ancestry ON public.permits.subject = ancestry.id 
        WHERE public.permits.holder = profile AND public.permits.is_active
        ORDER BY ancestry.distance ASC
        LIMIT 1;

        RETURN authority;
    END;
$$ LANGUAGE plpgsql;
