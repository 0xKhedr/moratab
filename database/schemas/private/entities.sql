CREATE TABLE IF NOT EXISTS private.entities (
    id      UUID PRIMARY KEY, -- IMMUTABLE
    label   VARCHAR(64) NOT NULL -- IMMUTABLE
);



--> Policies
ALTER TABLE private.entities ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON private.entities FOR SELECT
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), id)::public.permits_authority >= 'default'
);
