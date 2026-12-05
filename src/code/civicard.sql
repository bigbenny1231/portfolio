create table allowed_domain (
  domain text primary key,            -- e.g. 'clerk.house.gov'; subdomains of it are allowed too
  tier smallint not null check (tier between 1 and 4),
  note text not null
);

create or replace function domain_is_allowed(d text) returns boolean
language sql stable as $$
  select exists (
    select 1 from allowed_domain a
    where d = a.domain or d like '%.' || a.domain
  );
$$;

create or replace function source_allowlist_guard() returns trigger
language plpgsql as $$
begin
  if not domain_is_allowed(new.domain) then
    raise exception 'source domain % is not on the allowlist', new.domain;
  end if;
  return new;
end $$;

create trigger trg_source_allowlist before insert or update on source
for each row execute function source_allowlist_guard();
