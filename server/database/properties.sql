CREATE TABLE IF NOT EXISTS properties (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user        INTEGER REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    name        VARCHAR(60) NOT NULL,
    description VARCHAR(1024),
    location    POINT,
    purpose     purpose NOT NULL default 'residential',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)
