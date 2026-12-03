-- SOMENTE homologação nova: não executar na produção ou em banco existente.
-- Base fechada necessária antes das duas migrações revisadas.
-- Não cria contas, senhas, anúncios ou dados empresariais.
begin;
set local lock_timeout = '5s';

do $$
begin
  if exists (select 1 from information_schema.tables
    where table_schema='public' and table_type='BASE TABLE'
      and table_name in ('admin_users','properties','contact_forms',
        'property_inquiries','leads','agency_settings')) then
    raise exception 'Base exclusiva para projeto vazio; nenhuma alteração aplicada';
  end if;
end $$;

create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  name text not null,
  role text not null check (role in ('admin','corretor')),
  status text not null default 'pending'
    check (status in ('pending','active','approved','rejected','suspended')),
  creci text,
  created_at timestamptz default now(),
  approved_at timestamptz,
  approved_by uuid references public.admin_users(id)
);

create table public.properties (
  id serial primary key,
  title text not null,
  type text not null check (type in ('VENDA','ALUGUEL','LANÇAMENTO')),
  price_num numeric not null,
  price_display text not null,
  neighborhood text not null,
  address text not null,
  city text not null default 'São Paulo',
  cep varchar(10), number varchar(20), complement varchar(100),
  beds integer not null, baths integer not null,
  parking integer not null, area integer not null,
  image text not null,
  tags text[], highlight text, is_new boolean default false,
  description text,
  status text default 'rascunho'
    check (status in ('rascunho','ativo','inativo','vendido','alugado')),
  featured boolean default false,
  created_by uuid references public.admin_users(id),
  updated_by uuid references public.admin_users(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Compatibilidade da migração CRM com as tabelas históricas, sem políticas
-- públicas antigas, sem importar contatos e sem confirmar envios por elas.
create table public.contact_forms (
  id uuid primary key default gen_random_uuid(),
  name text not null, email text not null, phone text not null,
  subject text not null, message text not null,
  consent boolean default true,
  status text default 'pendente' check (status in ('pendente','resolvido')),
  created_at timestamptz default now()
);
create table public.property_inquiries (
  id uuid primary key default gen_random_uuid(),
  property_id integer not null,
  name text not null, email text not null, phone text not null,
  message text,
  status text default 'pendente' check (status in ('pendente','resolvido')),
  created_at timestamptz default now()
);

alter table public.admin_users enable row level security;
alter table public.properties enable row level security;
alter table public.contact_forms enable row level security;
alter table public.property_inquiries enable row level security;
revoke all on public.admin_users,public.properties,public.contact_forms,
  public.property_inquiries from public,anon,authenticated;
revoke all on sequence public.properties_id_seq from public,anon,authenticated;
-- As migrações seguintes concedem os privilégios necessários explicitamente.
commit;
