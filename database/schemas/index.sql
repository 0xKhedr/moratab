--> Global Schemas
REVOKE CREATE ON DATABASE postgres FROM PUBLIC;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;

CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private FROM PUBLIC;



--> Global Domains
CREATE DOMAIN public.name AS VARCHAR(60) CHECK (char_length(value) >= 3);
CREATE DOMAIN public.phone AS VARCHAR(30) CHECK (char_length(value) >= 1 AND value ~ '^\d*$');
CREATE DOMAIN public.paragraph AS VARCHAR(1024);
CREATE DOMAIN public.fraction AS REAL CHECK (value BETWEEN 0 AND 1);



--> Global Enumerated Types
CREATE TYPE public.purpose AS ENUM ('residential', 'medical', 'commercial', 'administrative');
CREATE TYPE public.permits_authority AS ENUM ('absent', 'default', 'sovereign', 'absolute');



--> Global Composite Types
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



--> Global Casts
CREATE OR REPLACE FUNCTION cast_contracts_extra_to_payments_extra(p_source public.contracts_extra)
    RETURNS public.payments_extra
    SECURITY DEFINER
    IMMUTABLE
    SET search_path = ''
AS $$
    BEGIN
        RETURN (p_source.name, p_source.amount)::public.payments_extra;
    END;
$$ LANGUAGE plpgsql;

CREATE CAST (public.contracts_extra AS public.payments_extra)
WITH FUNCTION cast_contracts_extra_to_payments_extra(public.contracts_extra) AS IMPLICIT;



--> Global Trigger Functions
CREATE OR REPLACE FUNCTION public.tgfn_insert_entities()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        INSERT INTO private.entities (id, label)
        VALUES (NEW.id, TG_TABLE_NAME);

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.tgfn_update_metadata()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        NEW.updated_at := CURRENT_TIMESTAMP;
        NEW.updated_by := current_setting('request.jwt.claims.profile', true)::UUID;

        RETURN NEW;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.tgfn_delete_entities()
    RETURNS TRIGGER
    SECURITY DEFINER
    SET search_path = ''
AS $$
    BEGIN
        DELETE FROM private.entities
        USING deleting
        WHERE private.entities.id = deleting.id;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;



--> Global Functions
CREATE OR REPLACE FUNCTION private.fn_get_ancestry(p_entity UUID)
    RETURNS TABLE (id UUID, distance INTEGER)
    SECURITY DEFINER
    STABLE
    SET search_path = ''
AS $$
    BEGIN
        RETURN QUERY
        WITH RECURSIVE ancestry AS (SELECT p_entity AS entity, 0 AS height
                                    UNION ALL
                                    SELECT private.edges.parent, ancestry.height + 1
                                    FROM private.edges
                                    JOIN ancestry ON private.edges.entity = ancestry.entity)
        SELECT entity, MAX(height)
        FROM ancestry
        GROUP BY entity; -- Inconvenient
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION private.fn_is_ancestor(p_ancestor UUID, p_entity UUID)
    RETURNS BOOLEAN
    SECURITY DEFINER
    STABLE
    SET search_path = ''
AS $$
    BEGIN
        RETURN EXISTS (SELECT 1
                       FROM private.fn_get_ancestry(p_entity)
                       WHERE id = p_ancestor);
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION private.fn_get_posterity(p_entity UUID)
    RETURNS TABLE (id UUID, distance INTEGER)
    SECURITY DEFINER
    STABLE
    SET search_path = ''
AS $$
    BEGIN
        RETURN QUERY
        WITH RECURSIVE posterity AS (SELECT entity, 1 AS depth
                                     FROM private.edges
                                     WHERE parent = p_entity
                                     UNION ALL
                                     SELECT private.edges.entity, posterity.depth + 1
                                     FROM private.edges
                                     JOIN posterity ON private.edges.parent = posterity.entity)
        SELECT entity, MIN(depth)
        FROM posterity
        GROUP BY entity; -- Inconvenient
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION private.fn_is_descendant(p_descendant UUID, p_entity UUID)
    RETURNS BOOLEAN
    SECURITY DEFINER
    STABLE
    SET search_path = ''
AS $$
    BEGIN
        RETURN EXISTS (SELECT 1
                       FROM private.fn_get_posterity(p_entity)
                       WHERE id = p_descendant);
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.fn_get_authority(p_profile UUID, p_entity UUID)
    RETURNS public.permits_authority
    SECURITY DEFINER
    STABLE
    SET search_path = ''
AS $$
    BEGIN
        RETURN (SELECT COALESCE(public.permits.authority, 'absent')
                FROM public.permits
                JOIN private.fn_get_ancestry(p_entity) AS ancestry ON public.permits.entity = ancestry.id
                WHERE public.permits.profile = p_profile AND public.permits.is_active
                ORDER BY ancestry.distance ASC, public.permits.authority DESC
                LIMIT 1);
    END;
$$ LANGUAGE plpgsql;
