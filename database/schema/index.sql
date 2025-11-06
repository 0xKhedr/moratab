DO $$
    BEGIN
        IF to_regtype("purpose") IS NULL THEN
            CREATE TYPE purpose AS ENUM ("residential", "medical", "commercial", "adminstrative");
        END IF;
    END
$$;

CREATE OR REPLACE FUNCTION tfn_update_timestamp()
    RETURNS TRIGGER
AS $$
    BEGIN
        UPDATE NEW
        SET updated_at = CURRENT_TIMESTAMP;

        RETURN NULL;
    END;
$$ LANGUAGE plpgsql;
