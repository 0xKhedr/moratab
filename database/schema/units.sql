CREATE TABLE IF NOT EXISTS units (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    complex     INTEGER NOT NULL REFERENCES complexes(id) ON DELETE CASCADE ON UPDATE CASCADE,
    name        VARCHAR(60) CHECK (char_length(name) >= 3),
    number      INTEGER,
    floor       INTEGER,
    stake       REAL DEFAULT 1 CHECK (stake BETWEEN 0 AND 1),
    purpose     purpose,
    description VARCHAR(1024),
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (complex, number),
    CHECK (name IS NOT NULL OR number IS NOT NULL)
);

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON units
REFERENCING NEW TABLE AS NEW
FOR EACH STATEMENT
EXECUTE FUNCTION tfn_update_timestamp();
