begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(1);
select has_schema('auth', 'Supabase Auth schema is provisioned');
select * from finish();
rollback;
