BEGIN;

ALTER TABLE users ALTER COLUMN id RESTART;
INSERT INTO users (username, password, name, email, phone, authority)
SELECT
    'user_' || id,
    MD5(RANDOM()::TEXT),
    'Synthetic User #' || id,
    'user_' || id || '@synthetic.com',
    (900000000000 + FLOOR(RANDOM() * 100000000000))::BIGINT::TEXT,
    (enum_range(NULL::users_authority))[floor(random() * array_length(enum_range(NULL::users_authority), 1)) + 1]
FROM generate_series(1, 1000) AS id;

ALTER TABLE complexes ALTER COLUMN id RESTART;
INSERT INTO complexes (complex, name, purpose, stake, description, location)
SELECT
    (RANDOM() * 1000 + 1)::INT,
    'Synthetic Complex #' || id,
    (enum_range(NULL::purpose))[floor(RANDOM() * array_length(enum_range(NULL::purpose), 1)) + 1],
    RANDOM(),
    'Synthetic descrtiption.',
    POINT(RANDOM() * 180 - 90, RANDOM() * 360 - 180)
FROM generate_series(1, 1000) AS id;

ALTER TABLE units ALTER COLUMN id RESTART;
INSERT INTO units (complex, name, number, floor, stake, purpose, description)
SELECT
    (RANDOM() * 1000 + 1)::INT,
    'Synthetic Unit #' || id,
    id,
    FLOOR(RANDOM() * 10) + 1,
    RANDOM(),
    (enum_range(NULL::purpose))[FLOOR(RANDOM() * array_length(enum_range(NULL::purpose), 1)) + 1],
    'Synthetic description.'
FROM generate_series(1, 1000) AS id;

ALTER TABLE clients ALTER COLUMN id RESTART;
INSERT INTO clients (name, phone)
SELECT
    'Syntehtic Client #' || id,
    (900000000000 + (RANDOM() * 100000000000))::BIGINT::TEXT
FROM generate_series(1, 1000) AS id;

ALTER TABLE contracts ALTER COLUMN id RESTART;
INSERT INTO contracts (unit, client, start_date, end_date, payment_amount, payment_interval, inflation_rate, inflation_interval, purpose, note)
SELECT
    (RANDOM() * 1000 + 1)::INT,
    (RANDOM() * 1000 + 1)::INT,
    NOW() - (RANDOM() * INTERVAL '365 days'),
    NOW() + INTERVAL '1 year' + (RANDOM() * INTERVAL '4 years'),
    (RANDOM() * 4500 + 500),
    INTERVAL '1 month',
    random() * 0.15,
    INTERVAL '1 year',
    (enum_range(NULL::purpose))[FLOOR(RANDOM() * array_length(enum_range(NULL::purpose), 1)) + 1],
    'Synthetic note.'
FROM generate_series(1, 100) AS id;

COMMIT;
