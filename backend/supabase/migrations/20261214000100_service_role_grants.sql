-- The init migration only grants table privileges to `authenticated`.
-- PostgREST still needs explicit SQL grants for `service_role` (RLS bypass does
-- not imply table privileges), and the reminder Edge Function connects with the
-- service-role key.
--
-- Keep `anon` with no access: every app query is authenticated.

grant usage on schema public to service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Future tables/functions created by the migration role get the same grants.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;
alter default privileges in schema public
  grant execute on functions to service_role;
