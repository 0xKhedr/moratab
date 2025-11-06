CREATE TABLE IF NOT EXISTS contracts (
    id                  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    unit                INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE ON UPDATE CASCADE,
    client              INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE ON UPDATE CASCADE,
    start_date          TIMESTAMPTZ(0) NOT NULL,
    end_date            TIMESTAMPTZ(0) NOT NULL,
    payment_amount      REAL NOT NULL,
    payment_interval    INTERVAL(0) NOT NULL,
    inflation_rate      REAL CHECK (inflation_rate BETWEEN 0 AND 1),
    inflation_interval  INTERVAL(0),
    taxation_rate       REAL CHECK (taxation_rate BETWEEN 0 AND 1),
    stake               REAL NOT NULL DEFAULT 1 CHECK (stake BETWEEN 0 AND 1),
    purpose             purpose,
    note                VARCHAR(1024),
    created_at          TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE FUNCTION contracts_tfn_insert_payments()
    RETURNS TRIGGER
AS $$
    DECLARE
        inflation_factor    REAL := COALESCE(NEW.inflation_rate, 0) + 1;
        inflation_cycle     FLOAT := COALESCE(EXTRACT(EPOCH FROM NEW.payment_interval) / EXTRACT(EPOCH FROM NULLIF(NEW.inflation_interval, INTERVAL '0')), 0);
        taxation_factor     REAL := COALESCE(NEW.taxation_rate, 0) + 1;
    BEGIN
        INSERT INTO payments (contract, due_date, due_amount, order_date)
        SELECT
            NEW.id,
            NEW.start_date + NEW.payment_interval * (ordinality - 1),
            NEW.payment_amount * inflation_factor ^ FLOOR(inflation_cycle * (ordinality - 1)) * taxation_factor,
            NEW.start_date + NEW.payment_interval * (ordinality - 1)
        FROM generate_series(NEW.start_date + NEW.payment_interval, NEW.end_date, NEW.payment_interval) WITH ORDINALITY;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER t_insert_payments AFTER INSERT ON contracts
FOR EACH ROW
WHEN (NEW.payment_interval <> INTERVAL "0")
EXECUTE FUNCTION contracts_tfn_insert_payments();

CREATE OR REPLACE TRIGGER t_update_timestamp AFTER UPDATE ON contracts
REFERENCING NEW TABLE AS NEW
FOR EACH STATEMENT
EXECUTE FUNCTION tfn_update_timestamp();
