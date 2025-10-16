CREATE TABLE IF NOT EXISTS payments (
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    contract        INTEGER REFERENCES contracts(id) ON DELETE CASCADE ON UPDATE CASCADE,
    due_date        DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    due_amount      REAL NOT NULL DEFAULT 0,
    actual_date,    DATE,
    actual_amount   REAL,
    order_date      DATE NOT NULL,
    postponements   INTEGER NOT NULL DEFAULT 0,
    note            VARCHAR(1024),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)