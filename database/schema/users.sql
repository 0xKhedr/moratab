DO $$
    BEGIN
        IF to_regtype('users_authority') IS NULL THEN
            CREATE TYPE users_authority AS ENUM ('absent', 'default', 'sovereign');
        END IF;
    END
$$;

CREATE TABLE IF NOT EXISTS users (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    complex     INTEGER NOT NULL REFERENCES complexes(id) ON UPDATE CASCADE,
    username    VARCHAR(30) NOT NULL UNIQUE CHECK (char_length(username) >= 3 AND username ~ '^(?:[a-zA-Z0-9]|[_.](?=[a-zA-Z0-9]|$))*$'),
    password    VARCHAR(60) NOT NULL,
    name        VARCHAR(60),
    email       VARCHAR(256),
    phone       VARCHAR(30) CHECK (char_length(phone) >= 1 AND phone ~ '^\d*$'),
    authority   users_authority NOT NULL DEFAULT 'default',
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE FUNCTION users_tfn_insert_complex()
    RETURNS TRIGGER
AS $$
    BEGIN
        INSERT INTO complexes (name)
        VALUES ('root')
        RETURNING id INTO NEW.complex;

        RETURN NEW;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_insert_complex BEFORE INSERT ON users
FOR EACH ROW
EXECUTE FUNCTION users_tfn_insert_complex();

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON users
REFERENCING NEW TABLE AS NEW
FOR EACH STATEMENT
EXECUTE FUNCTION tfn_update_timestamp();
