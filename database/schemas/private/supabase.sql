CREATE OR REPLACE FUNCTION private.supabase_fn_hook_authority(event JSONB)
    RETURNS JSONB
    SECURITY DEFINER
    STABLE
    SET search_path = ''
AS $$
    DECLARE
        v_profile   UUID;
    BEGIN
        SELECT id INTO v_profile
        FROM public.profiles
        WHERE "user" = (event ->> 'user_id')::UUID;

        IF NOT FOUND THEN
            RETURN event;
        END IF;

        event := jsonb_set(event, '{claims,profile}', to_jsonb(v_profile), TRUE);

        RETURN event;
    END;
$$ LANGUAGE plpgsql;
