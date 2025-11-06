CREATE TABLE IF NOT EXISTS complexes (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    complex     INTEGER REFERENCES complexes(id) ON DELETE CASCADE ON UPDATE CASCADE,
    name        VARCHAR(60) NOT NULL CHECK (char_length(name) >= 3),
    stake       REAL DEFAULT 1 CHECK (stake BETWEEN 0 AND 1),
    purpose     purpose,
    description VARCHAR(1024),
    location    POINT,
    created_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (complex, name)
);

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON complexes
REFERENCING NEW TABLE AS NEW
FOR EACH STATEMENT
EXECUTE FUNCTION tfn_update_timestamp();
