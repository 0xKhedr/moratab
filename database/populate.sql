BEGIN;

INSERT INTO public.profiles ("user")
SELECT id
FROM auth.users;

INSERT INTO public.complexes (path, name, purpose, description, location)
SELECT
    path || id,
    'Synthetic Complex #' || id,
    (enum_range(NULL::public.purpose))[FLOOR(RANDOM() * array_length(enum_range(NULL::public.purpose), 1)) + 1],
    'Synthetic complex description.',
    POINT((RANDOM() * 180) - 90, (RANDOM() * 360) - 180)
FROM public.complexes;

INSERT INTO public.units (path, name, number, floor, stake, purpose, description)
SELECT
    path || id,
    'Synthetic Unit #' || id,
    id % 100,
    (RANDOM() * 10)::INT,
    stake,
    purpose,
    'Synthetic unit description.'
FROM public.complexes;

INSERT INTO public.contracts (path, start_date, end_date, payment_amount, payment_interval, inflation_rate, inflation_interval, taxation_rate, stake, purpose, note)
SELECT
    path || id,
    NOW(),
    NOW() + RANDOM() * INTERVAL '1 year' + INTERVAL '1 year',
    RANDOM() * 3000 + 1000,
    INTERVAL '1 month',
    RANDOM() * 0.1,
    INTERVAL '1 year',
    0.1,
    stake,
    purpose,
    'Synthetic contract note.'
FROM public.units;

INSERT INTO public.clients (path, name, phone)
SELECT
    path || id,
    'Synthetic Client #' || id,
    (900000000000 + (RANDOM() * 100000000000))::BIGINT::TEXT
FROM public.contracts;

INSERT INTO public.permits (holder, subject, authority, is_active)
SELECT
    holder,
    subject,
    (enum_range(NULL::public.permits_authority))[FLOOR(RANDOM() * array_length(enum_range(NULL::public.permits_authority), 1)) + 1],
    TRUE
FROM (SELECT
      path || id AS subject,
      (SELECT id
       FROM public.profiles
       WHERE public.profiles.id <> path[1]     
       ORDER BY RANDOM()
       LIMIT 1) AS holder
      FROM public.units)

COMMIT;
