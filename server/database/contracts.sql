CREATE TABLE IF NOT EXISTS contracts (
    id                  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    unit                INTEGER REFERENCES units(id) ON DELETE CASCADE ON UPDATE CASCADE,
    client              INTEGER REFERENCES clients(id) ON DELETE CASCADE ON UPDATE CASCADE,
    start               DATE NOT NULL DEFAULT CURRENT_DATE,
    end                 DATE NOT NULL,
    payment_interval    INTEGER NOT NULL,
    payment_amount      REAL NOT NULL,
    inflation_interval  INTEGER,
    inflation_rate      REAL,
    is_monthly          BOOLEAN NOT NULL DEFAULT TRUE,
    document            document
    purpose             purpose,
    note                VARCHAR(1024),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
