DO $$ BEGIN IF regtype('purpose') IS NULL THEN CREATE TYPE purpose AS ENUM ('residential', 'medical', 'commercial', 'adminstrative'); END IF; END $$;
DO $$ BEGIN IF regtype('document') IS NULL THEN CREATE TYPE document AS (data BYTEA, type VARCHAR(30)); END IF; END $$;
