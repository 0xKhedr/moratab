CREATE TABLE IF NOT EXISTS private.edges (
    entity  UUID NOT NULL REFERENCES private.entities(id) ON UPDATE CASCADE ON DELETE CASCADE,
    parent  UUID NOT NULL REFERENCES private.entities(id) ON UPDATE CASCADE ON DELETE CASCADE,

    PRIMARY KEY (entity, parent)
);



--> Policies
ALTER TABLE private.edges ENABLE ROW LEVEL SECURITY;

CREATE POLICY plc_select ON private.edges FOR SELECT
USING (
    private.fn_is_ancestor((SELECT current_setting('request.jwt.claims.profile', true)::UUID), entity) OR
    public.fn_get_authority((SELECT current_setting('request.jwt.claims.profile', true)::UUID), entity)::public.permits_authority >= 'default'
);
