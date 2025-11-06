DO $$
    BEGIN
        IF to_regtype('permits_authority') IS NULL THEN
            CREATE TYPE permits_authority AS ENUM ('absent', 'default', 'sovereign');
        END IF;
    END
$$;

CREATE TABLE IF NOT EXISTS permits (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    holder      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    subject     INTEGER NOT NULL,
    authority   permits_authority NOT NULL DEFAULT 'default',
    is_active   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (holder, subject)
);

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON permits
REFERENCING NEW TABLE AS NEW
FOR EACH STATEMENT
EXECUTE FUNCTION tfn_update_timestamp();
