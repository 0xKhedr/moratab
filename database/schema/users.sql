DO $$
    BEGIN
        IF to_regtype('users_authority') IS NULL THEN
            CREATE TYPE users_authority AS ENUM ('absent', 'default', 'sovereign');
        END IF;
    END
$$;

CREATE TABLE IF NOT EXISTS users (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username    VARCHAR(30) NOT NULL UNIQUE CHECK (char_length(username) >= 3 AND username ~ '^(?:[a-zA-Z0-9]|[_.](?=[a-zA-Z0-9]|$))*$'),
    password    VARCHAR(60) NOT NULL,
    name        VARCHAR(60),
    email       VARCHAR(256),
    phone       VARCHAR(30) CHECK (char_length(phone) >= 1 AND phone ~ '^\d*$'),
    authority   users_authority NOT NULL DEFAULT 'default',
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON users
REFERENCING NEW TABLE AS NEW
FOR EACH STATEMENT
EXECUTE FUNCTION tfn_update_timestamp();
