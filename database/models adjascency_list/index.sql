--> Domains
CREATE DOMAIN public.name AS VARCHAR(60) CHECK (char_length(value) >= 3);
CREATE DOMAIN public.phone AS VARCHAR(30) CHECK (char_length(value) >= 1 AND value ~ '^\d*$');
CREATE DOMAIN public.paragraph AS VARCHAR(1024);
CREATE DOMAIN public.fraction AS REAL CHECK (value BETWEEN 0 AND 1);



--> Enumerated Types
CREATE TYPE public.profiles_authority AS ENUM ('absent', 'default', 'sovereign');
CREATE TYPE public.permits_authority AS ENUM ('absent', 'default', 'sovereign');
CREATE TYPE public.transactions_method AS ENUM ('check', 'deposit', 'general journal');
CREATE TYPE public.purpose AS ENUM ('residential', 'medical', 'commercial', 'administrative');



--> Composite Types
CREATE TYPE public.contracts_extra AS (
    name        public.name,
    amount      REAL,
    interval    INTEGER
);

CREATE TYPE public.payments_installment AS (
    date    TIMESTAMPTZ,
    amount  REAL
);

CREATE TYPE public.payments_extra AS (
    name            public.name
    amount          REAL,
    installments    public.payments_installment[],
    note            public.paragraph,
);



--> Triggers
CREATE OR REPLACE FUNCTION public.tfn_insert_entity()
    RETURNS TRIGGER
    SECURITY DEFINER
AS $$
    BEGIN
        INSERT INTO public.entities (parent)
        VALUES NEW.id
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
