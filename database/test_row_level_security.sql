--> Tables
DROP TABLE IF EXISTS public.rls_table CASCADE;
CREATE TABLE public.rls_table (
    id  INTEGER
);

INSERT INTO public.rls_table
SELECT generate_series(1, 5);

INSERT INTO public.rls_table
SELECT generate_series(1, 5);



--> Counters
DROP SEQUENCE IF EXISTS public.rls_counter_1;
CREATE SEQUENCE public.rls_counter_1 START 1;

GRANT UPDATE ON SEQUENCE public.rls_counter_1 TO authenticated;


DROP SEQUENCE IF EXISTS public.rls_counter_2;
CREATE SEQUENCE public.rls_counter_2 START 1;

GRANT UPDATE ON SEQUENCE public.rls_counter_2 TO authenticated;


DROP SEQUENCE IF EXISTS public.rls_counter_3;
CREATE SEQUENCE public.rls_counter_3 START 1;

GRANT UPDATE ON SEQUENCE public.rls_counter_3 TO authenticated;



--> Functions
CREATE OR REPLACE FUNCTION public.rls_fn_1(give_me BOOLEAN)
    RETURNS BOOLEAN
    SECURITY DEFINER
    STABLE
    SET search_path = ''
AS $$
    BEGIN
        PERFORM nextval('public.rls_counter_1');

        RETURN TRUE;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.rls_fn_2(give_me BOOLEAN)
    RETURNS BOOLEAN
    SECURITY DEFINER
    STABLE
    SET search_path = ''
AS $$
    BEGIN
        PERFORM nextval('public.rls_counter_2');

        RETURN TRUE;
    END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.rls_fn_3(give_me BOOLEAN)
    RETURNS BOOLEAN
    SECURITY DEFINER
    STABLE
    SET search_path = ''
AS $$
    BEGIN
        PERFORM public.rls_fn_2(TRUE);
        
        PERFORM nextval('public.rls_counter_3');

        RETURN TRUE;
    END;
$$ LANGUAGE plpgsql;



--> Policies
ALTER TABLE public.rls_table ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS rls_policy ON public.rls_table;
CREATE POLICY rls_policy ON public.rls_table FOR SELECT 
USING (
    public.rls_fn_3(public.rls_fn_1(TRUE))
);



--> Queries
SELECT setval('public.rls_counter_1', 1, TRUE);
SELECT setval('public.rls_counter_2', 1, TRUE);
SELECT setval('public.rls_counter_3', 1, TRUE);

SELECT *
FROM public.rls_table;



SELECT 
    'FN01 Arguement Function' AS step, 
    last_value - 1 AS calls 
FROM public.rls_counter_1
UNION ALL
SELECT 
    'FN02 Inner Function' AS step,
    last_value - 1 AS calls
FROM public.rls_counter_2
UNION ALL
SELECT 
    'FN03 Main Function' AS step, 
    last_value - 1 AS calls
FROM public.rls_counter_3;
