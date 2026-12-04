create type public.app_role as enum ('admin', 'user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles read" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''));
  insert into public.user_roles (user_id, role)
  values (new.id, case when exists (select 1 from public.user_roles where role = 'admin') then 'user'::public.app_role else 'admin'::public.app_role end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid,
  company_name text not null default '',
  contact_name text default '',
  phone text default '',
  whatsapp text default '',
  email text default '',
  website text default '',
  domain text default '',
  address text default '',
  city text default '',
  state text default '',
  latitude double precision,
  longitude double precision,
  segment text default '',
  service text default '',
  source text default '',
  source_url text default '',
  external_id text default '',
  reason text default '',
  captured_at timestamptz default now(),
  status text not null default 'novo',
  is_available boolean not null default true,
  assigned_to_id text default '',
  assigned_to_name text default '',
  assigned_at timestamptz,
  invalid_reason text default '',
  last_contact_at timestamptz,
  follow_up_at text default '',
  deal_value numeric(14,2) default 0,
  contract_value numeric(14,2) default 0,
  pipeline_position integer default 0
);
create index on public.leads (status);
create index on public.leads (assigned_to_id);
create index on public.leads (captured_at);

create table public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid,
  lead_id uuid references public.leads(id) on delete cascade,
  lead_company text default '',
  lead_owner_id text default '',
  actor_id text default '',
  actor_name text default '',
  type text default '',
  message text default '',
  status_from text,
  status_to text
);
create index on public.lead_activities (lead_id);

create table public.lead_claims (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid,
  lead_id uuid references public.leads(id) on delete cascade,
  lead_company text default '',
  user_id text default '',
  user_name text default '',
  claimed_at timestamptz,
  released_at timestamptz,
  active boolean default true
);

create table public.lead_tasks (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid,
  lead_id uuid references public.leads(id) on delete cascade,
  lead_company text default '',
  owner_id text default '',
  owner_name text default '',
  title text not null default '',
  due_at timestamptz,
  done boolean not null default false,
  done_at timestamptz
);
create index on public.lead_tasks (owner_id);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid,
  action text default '',
  details text default '',
  actor_id text default '',
  actor_name text default '',
  entity_type text default '',
  entity_id text default ''
);

create table public.agent_configs (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid,
  enabled boolean default false,
  leads_per_day integer default 20,
  interval_minutes integer default 60,
  region text default 'Todo o Brasil',
  segments jsonb default '[]',
  place_types jsonb default '[]',
  cities jsonb default '[]',
  radius_km integer default 10,
  services jsonb default '[]',
  last_run_at timestamptz,
  last_run_status text default '',
  last_run_message text default '',
  last_run_created integer default 0
);

create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid,
  started_at timestamptz,
  finished_at timestamptz,
  provider text default '',
  trigger text default '',
  status text default '',
  leads_found integer default 0,
  leads_created integer default 0,
  duplicates integer default 0,
  queries jsonb default '[]',
  error_message text default ''
);

create table public.integration_configs (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid,
  provider text default '',
  last_check_at timestamptz,
  last_check_status text default '',
  last_check_message text default '',
  updated_by_name text default ''
);

create table public.support_conversations (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid,
  title text default 'Nova conversa',
  user_id text default '',
  user_name text default '',
  last_message_at timestamptz
);

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid,
  conversation_id uuid references public.support_conversations(id) on delete cascade,
  role text default 'user',
  content text default ''
);

do $$
declare t text;
begin
  foreach t in array array['leads','lead_activities','lead_claims','lead_tasks','activity_logs','agent_configs','agent_runs','integration_configs','support_conversations','support_messages'] loop
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;