INSERT INTO public.profiles ("user", name)
SELECT id, 'User ' || SUBSTRING(id::text, 1, 8)
FROM auth.users;

INSERT INTO public.clients (profile, name, phone, note)
SELECT 
    j_profile.id,
    'Client ' || i,
    '1555' || LPAD(i::text, 6, '0'),
    'Client Note ' || i
FROM generate_series(1, 1000) i
CROSS JOIN LATERAL (
    SELECT id
    FROM public.profiles
    WHERE i IS NOT NULL
    ORDER BY random()
    LIMIT 1
) AS j_profile;

INSERT INTO public.complexes (folder, name, description, location)
SELECT 
    j_profile.id,
    'Complex ' || i, 
    'Description ' || i, 
    point(30.0 + RANDOM(), 31.0 + RANDOM())
FROM generate_series(1, 1000) i
CROSS JOIN LATERAL (
    SELECT id
    FROM public.profiles
    WHERE i IS NOT NULL
    ORDER BY random()
    LIMIT 1
) AS j_profile;

INSERT INTO public.units (folder, name, number, floor, description)
SELECT 
    j_complex.id,
    'Unit ' || i,
    i, 
    FLOOR(RANDOM() * 20 + 1)::int,
    'Unit Description ' || i
FROM generate_series(1, 1000) i
CROSS JOIN LATERAL (
    SELECT id
    FROM public.complexes
    WHERE i IS NOT NULL
    ORDER BY random()
    LIMIT 1
) AS j_complex;

INSERT INTO public.contracts (
    unit, client, start_date, payment_date, end_date, 
    payment_amount, payment_interval, inflation_rate, 
    inflation_interval, taxation_rate
)
SELECT 
    j_unit.id,
    j_client.id,
    NOW() - (random() * 365 || ' days')::interval,    
    NOW() - (random() * 365 || ' days')::interval,    
    NOW() + (random() * 365 || ' days')::interval,    
    (random() * 4000 + 1000)::numeric(10,2),          
    INTERVAL '1 month',
    0.05, 
    INTERVAL '1 year',
    0.10
FROM generate_series(1, 1000) AS i
CROSS JOIN LATERAL (
    SELECT public.profiles.id 
    FROM public.profiles
    WHERE i IS NOT NULL
    ORDER BY random() 
    LIMIT 1
) AS j_profile
CROSS JOIN LATERAL (
    SELECT public.units.id 
    FROM public.units
    JOIN public.complexes ON public.units.folder = public.complexes.id
    WHERE public.complexes.folder = j_profile.id
    ORDER BY random() 
    LIMIT 1
) AS j_unit
CROSS JOIN LATERAL (
    SELECT public.clients.id
    FROM public.clients
    WHERE public.clients.profile = j_profile.id 
    ORDER BY random() 
    LIMIT 1
) AS j_client
WHERE j_unit.id IS NOT NULL AND j_client.id IS NOT NULL;
