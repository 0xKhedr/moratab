CREATE TABLE IF NOT EXISTS payments (
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    contract        INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE ON UPDATE CASCADE,
    due_date        TIMESTAMPTZ(0) NOT NULL,
    due_amount      REAL NOT NULL,
    actual_date     TIMESTAMPTZ(0),
    actual_amount   REAL,
    order_date      TIMESTAMPTZ(0) NOT NULL,
    postponements   INTEGER NOT NULL DEFAULT 0,
    note            VARCHAR(1024),
    created_at      TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON payments
REFERENCING NEW TABLE AS NEW
FOR EACH STATEMENT
EXECUTE FUNCTION tfn_update_timestamp();
