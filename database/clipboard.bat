@echo off
cd /d "%~dp0schemas"

(
    type "index.sql"
    type "public\profiles.sql"
    type "public\complexes.sql"
    type "public\units.sql"
    type "public\clients.sql"
    type "public\contracts.sql"
    type "public\payments.sql"
    type "private\entities.sql"
    type "private\edges.sql"
    type "public\permits.sql"
    type "private\supabase.sql"
) | clip
