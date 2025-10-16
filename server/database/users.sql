DO $$ BEGIN IF regtype('users_authority') IS NULL THEN CREATE TYPE users_authority AS ENUM ('absent', 'default', 'sovereign'); END IF; END $$;

CREATE TABLE IF NOT EXISTS users (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username    VARCHAR(30) NOT NULL UNIQUE,
    password    VARCHAR(60) NOT NULL,
    name        VARCHAR(60),
    email       VARCHAR(256),
    phone       VARCHAR,
    authority   users_authority NOT NULL DEFAULT 'default',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP

    CHECK (char_length(username) >= 3 AND username ~ '^(?:[a-zA-Z0-9]|[_.](?=[a-zA-Z0-9]|$))*$'),
)
