-- =============================================================================
-- NORMA — SISTEMAS DE MARCA
-- Migration 0001: Schema inicial, máquina de estados, RLS e Storage privado
-- =============================================================================
-- Referências: PRD.md (Seção 8) e GEMINI.md (Regras de Negócio e Segurança)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. EXTENSIONS & PRIVATE SCHEMA
-- -----------------------------------------------------------------------------
create extension if not exists pgcrypto with schema extensions;

-- Schema privado (não exposto pelo PostgREST/Data API) para helpers SECURITY DEFINER
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. CUSTOM ENUMS (criação idempotente)
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role' and typnamespace = 'public'::regnamespace) then
    create type public.user_role as enum ('client', 'admin');
  end if;

  if not exists (select 1 from pg_type where typname = 'package_slug' and typnamespace = 'public'::regnamespace) then
    create type public.package_slug as enum (
      'social-media',
      'identidade-visual',
      'branding-completo'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'order_status' and typnamespace = 'public'::regnamespace) then
    create type public.order_status as enum (
      'awaiting_briefing',
      'ready_to_schedule',
      'meeting_scheduled',
      'in_production',
      'awaiting_review',
      'completed',
      'canceled'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'order_phase' and typnamespace = 'public'::regnamespace) then
    create type public.order_phase as enum ('strategy', 'visual');
  end if;

  if not exists (select 1 from pg_type where typname = 'briefing_status' and typnamespace = 'public'::regnamespace) then
    create type public.briefing_status as enum ('draft', 'submitted');
  end if;

  if not exists (select 1 from pg_type where typname = 'meeting_status' and typnamespace = 'public'::regnamespace) then
    create type public.meeting_status as enum (
      'scheduled',
      'completed',
      'no_show',
      'canceled'
    );
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 3. TABELAS PRINCIPAIS
-- -----------------------------------------------------------------------------

-- 3.1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null unique,
  company_name text,
  tax_id text,
  role public.user_role not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.2. orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete restrict,
  package_slug public.package_slug not null,
  addons jsonb not null default '[]'::jsonb,
  is_fast_track boolean not null default false,
  base_price_cents integer not null check (base_price_cents > 0),
  total_price_cents integer not null check (total_price_cents >= base_price_cents),
  business_days_sla integer not null check (business_days_sla > 0),
  status public.order_status not null default 'awaiting_briefing',
  current_phase public.order_phase,
  revisions_included integer not null default 2 check (revisions_included >= 0),
  revisions_used integer not null default 0 check (revisions_used >= 0),
  remaining_business_days integer check (remaining_business_days is null or remaining_business_days >= 0),
  due_date date,
  gateway_payment_id text unique,
  terms_accepted_at timestamptz,
  status_changed_at timestamptz not null default now(),
  production_started_at timestamptz,
  review_started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_addons_is_array check (jsonb_typeof(addons) = 'array'),
  constraint orders_phase_matches_package check (
    (package_slug = 'branding-completo' and current_phase is not null)
    or (package_slug <> 'branding-completo' and current_phase is null)
  )
);

-- 3.3. briefings (1:1 com orders)
create table if not exists public.briefings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  base_answers jsonb not null default '{}'::jsonb,
  module_answers jsonb not null default '{}'::jsonb,
  references_list jsonb not null default '[]'::jsonb,
  status public.briefing_status not null default 'draft',
  reminder_sent_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint briefings_base_answers_is_object check (jsonb_typeof(base_answers) = 'object'),
  constraint briefings_module_answers_is_object check (jsonb_typeof(module_answers) = 'object'),
  constraint briefings_references_is_array check (jsonb_typeof(references_list) = 'array'),
  constraint briefings_submitted_timestamp_consistency check (
    (status = 'draft' and submitted_at is null)
    or (status = 'submitted' and submitted_at is not null)
  )
);

-- 3.4. meetings (sincronizado com Cal.com)
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  cal_booking_uid text not null unique,
  scheduled_at timestamptz not null,
  meeting_url text,
  status public.meeting_status not null default 'scheduled',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.5. presentations
create table if not exists public.presentations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  round_number integer not null check (round_number >= 1),
  stage public.order_phase not null default 'visual',
  pdf_storage_path text not null,
  video_url text,
  notes text,
  created_at timestamptz not null default now(),
  constraint presentations_order_stage_round_unique unique (order_id, stage, round_number)
);

-- 3.6. revisions
create table if not exists public.revisions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  presentation_id uuid not null references public.presentations(id) on delete cascade,
  round_number integer not null check (round_number >= 1),
  feedback_text text not null check (char_length(trim(feedback_text)) >= 10),
  is_paid_extra boolean not null default false,
  extra_payment_id text unique,
  created_at timestamptz not null default now()
);

-- 3.7. final_deliverables (1:1 com orders)
create table if not exists public.final_deliverables (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  zip_storage_path text not null,
  brandbook_storage_path text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.8. order_status_events (trilha de auditoria e idempotência de transições)
create table if not exists public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  from_phase public.order_phase,
  to_phase public.order_phase,
  actor_id uuid references public.profiles(id) on delete set null,
  source text not null default 'system',
  idempotency_key text unique,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. ÍNDICES (FKs, RLS e queries operacionais / Crons)
-- -----------------------------------------------------------------------------
create index if not exists orders_client_id_idx
  on public.orders (client_id);

create index if not exists orders_admin_queue_idx
  on public.orders (status, is_fast_track desc, due_date asc nulls last, created_at asc);

create index if not exists orders_fast_track_weekly_idx
  on public.orders (created_at)
  where is_fast_track = true and status <> 'canceled';

create index if not exists orders_awaiting_review_cron_idx
  on public.orders (review_started_at)
  where status = 'awaiting_review';

create index if not exists briefings_reminder_cron_idx
  on public.briefings (created_at)
  where status = 'draft' and reminder_sent_at is null;

create index if not exists meetings_order_id_idx
  on public.meetings (order_id);

create index if not exists presentations_order_id_idx
  on public.presentations (order_id);

create index if not exists revisions_order_id_idx
  on public.revisions (order_id);

create index if not exists revisions_presentation_id_idx
  on public.revisions (presentation_id);

create index if not exists order_status_events_order_id_idx
  on public.order_status_events (order_id, created_at desc);

create index if not exists order_status_events_actor_id_idx
  on public.order_status_events (actor_id);

-- -----------------------------------------------------------------------------
-- 5. FUNÇÕES AUXILIARES (SCHEMA PRIVADO)
-- -----------------------------------------------------------------------------

-- 5.1. Parse seguro de UUID (usado em políticas de Storage sem lançar erro de cast)
create or replace function private.try_parse_uuid(input text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return input::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

-- 5.2. Verifica se o usuário autenticado é admin
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

-- 5.3. Verifica se o usuário autenticado é dono do pedido
create or replace function private.owns_order(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_order_id is not null and exists (
    select 1
    from public.orders
    where id = p_order_id
      and client_id = (select auth.uid())
  );
$$;

-- 5.4. Regra #8: Download de final-packages somente quando orders.status = 'completed'
create or replace function private.can_download_final_package(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_order_id is not null and exists (
    select 1
    from public.orders
    where id = p_order_id
      and client_id = (select auth.uid())
      and status = 'completed'
  );
$$;

-- 5.5. Regra #3: Upload/alteração em briefing-uploads somente enquanto briefing = 'draft'
create or replace function private.can_edit_briefing_uploads(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_order_id is not null and exists (
    select 1
    from public.orders o
    join public.briefings b on b.order_id = o.id
    where o.id = p_order_id
      and o.client_id = (select auth.uid())
      and b.status = 'draft'
  );
$$;

revoke all on function private.try_parse_uuid(text) from public, anon;
revoke all on function private.is_admin() from public, anon;
revoke all on function private.owns_order(uuid) from public, anon;
revoke all on function private.can_download_final_package(uuid) from public, anon;
revoke all on function private.can_edit_briefing_uploads(uuid) from public, anon;

grant execute on function private.try_parse_uuid(text) to authenticated, service_role;
grant execute on function private.is_admin() to authenticated, service_role;
grant execute on function private.owns_order(uuid) to authenticated, service_role;
grant execute on function private.can_download_final_package(uuid) to authenticated, service_role;
grant execute on function private.can_edit_briefing_uploads(uuid) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 6. TRIGGERS DE AUDITORIA E TRAVAS DE NEGÓCIO (MÁQUINA DE ESTADOS)
-- -----------------------------------------------------------------------------

-- 6.1. Atualização automática de updated_at
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 6.2. Criação automática de profile ao criar usuário no Supabase Auth
-- Segurança: nunca lê `role` de raw_user_meta_data (sempre cria como 'client')
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'client'
  )
  on conflict (id) do update
  set email = excluded.email;

  return new;
end;
$$;

-- 6.3. Bloqueio de escalonamento de privilégio em profiles.role por clientes
create or replace function private.prevent_profile_role_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and not (select private.is_admin()) then
    if new.role is distinct from old.role then
      raise exception 'Alteração de papel (role) não permitida para o cliente.';
    end if;
    if new.email is distinct from old.email then
      raise exception 'O e-mail do perfil é gerenciado pelo Supabase Auth.';
    end if;
  end if;
  return new;
end;
$$;

-- 6.4. Regra #3: Após 'submitted', briefing é somente leitura para o cliente
create or replace function private.enforce_briefing_immutability()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'submitted' then
    if new.status <> 'submitted' then
      raise exception 'Um briefing enviado (submitted) não pode retornar para rascunho (draft).';
    end if;

    if current_user = 'authenticated' and not (select private.is_admin()) then
      if new.base_answers is distinct from old.base_answers
         or new.module_answers is distinct from old.module_answers
         or new.references_list is distinct from old.references_list
         or new.submitted_at is distinct from old.submitted_at then
        raise exception 'Briefing já enviado é somente leitura para o cliente.';
      end if;
    end if;
  end if;

  if old.status = 'draft' and new.status = 'submitted' and new.submitted_at is null then
    new.submitted_at := now();
  end if;

  return new;
end;
$$;

-- 6.5. Regra #2: Trava de Agenda — impossível agendar reunião sem briefing submitted
create or replace function private.enforce_meeting_briefing_gate()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_briefing_status public.briefing_status;
begin
  select status
    into v_briefing_status
    from public.briefings
   where order_id = new.order_id;

  if v_briefing_status is distinct from 'submitted' then
    raise exception 'Trava de Agenda: a reunião de alinhamento só pode ser criada após o envio do briefing (status = submitted).';
  end if;

  return new;
end;
$$;

-- 6.6. Regras #1, #5 e #7: Máquina de estados linear de orders e transição de 2 fases (Pacote 03)
create or replace function private.enforce_order_state_machine()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_briefing_status public.briefing_status;
begin
  -- Se o status mudou, valida a transição linear
  if new.status is distinct from old.status then
    if old.status in ('completed', 'canceled') then
      raise exception 'Pedido em estado terminal (%) não pode sofrer novas transições.', old.status;
    end if;

    case old.status
      when 'awaiting_briefing' then
        if new.status not in ('ready_to_schedule', 'canceled') then
          raise exception 'Transição inválida de awaiting_briefing para %.', new.status;
        end if;
        if new.status = 'ready_to_schedule' then
          select status into v_briefing_status
            from public.briefings
           where order_id = new.id;
          if v_briefing_status is distinct from 'submitted' then
            raise exception 'Pedido só avança para ready_to_schedule após briefing submitted.';
          end if;
        end if;

      when 'ready_to_schedule' then
        if new.status not in ('meeting_scheduled', 'canceled') then
          raise exception 'Transição inválida de ready_to_schedule para %.', new.status;
        end if;

      when 'meeting_scheduled' then
        if new.status not in ('in_production', 'ready_to_schedule', 'canceled') then
          raise exception 'Transição inválida de meeting_scheduled para %.', new.status;
        end if;

      when 'in_production' then
        if new.status not in ('awaiting_review', 'canceled') then
          raise exception 'Transição inválida de in_production para %.', new.status;
        end if;

      when 'awaiting_review' then
        if new.status not in ('in_production', 'completed') then
          raise exception 'Transição inválida de awaiting_review para %.', new.status;
        end if;
        -- Regra #7: Pacote 03 não conclui diretamente na fase strategy
        if new.status = 'completed'
           and old.package_slug = 'branding-completo'
           and old.current_phase = 'strategy' then
          raise exception 'Branding Completo exige aprovação da fase visual antes de concluir o pedido.';
        end if;
    end case;

    new.status_changed_at := now();

    if new.status = 'in_production' and old.production_started_at is null then
      new.production_started_at := now();
    end if;

    if new.status = 'awaiting_review' then
      new.review_started_at := now();
    end if;

    if new.status = 'completed' and new.completed_at is null then
      new.completed_at := now();
    end if;
  end if;

  -- Regra #7: Transição de fase strategy -> visual no Branding Completo reseta revisões
  if old.current_phase = 'strategy' and new.current_phase = 'visual' then
    if old.package_slug <> 'branding-completo' then
      raise exception 'Apenas o pacote branding-completo possui fases strategy e visual.';
    end if;
    new.revisions_used := 0;
  elsif old.current_phase = 'visual' and new.current_phase = 'strategy' then
    raise exception 'Não é permitido retornar da fase visual para strategy.';
  end if;

  return new;
end;
$$;

-- 6.7. Registro automático na tabela de auditoria order_status_events
create or replace function private.log_order_status_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_events (
      order_id,
      from_status,
      to_status,
      from_phase,
      to_phase,
      actor_id,
      source
    ) values (
      new.id,
      null,
      new.status,
      null,
      new.current_phase,
      (select auth.uid()),
      case when (select auth.uid()) is null then 'system' else 'authenticated' end
    );
  elsif new.status is distinct from old.status or new.current_phase is distinct from old.current_phase then
    insert into public.order_status_events (
      order_id,
      from_status,
      to_status,
      from_phase,
      to_phase,
      actor_id,
      source
    ) values (
      new.id,
      old.status,
      new.status,
      old.current_phase,
      new.current_phase,
      (select auth.uid()),
      case when (select auth.uid()) is null then 'system' else 'authenticated' end
    );
  end if;

  return new;
end;
$$;

-- Vincular triggers
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function private.prevent_profile_role_escalation();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function private.set_updated_at();

drop trigger if exists orders_enforce_state_machine on public.orders;
create trigger orders_enforce_state_machine
  before update on public.orders
  for each row execute function private.enforce_order_state_machine();

drop trigger if exists orders_log_status_event on public.orders;
create trigger orders_log_status_event
  after insert or update of status, current_phase on public.orders
  for each row execute function private.log_order_status_event();

drop trigger if exists briefings_set_updated_at on public.briefings;
create trigger briefings_set_updated_at
  before update on public.briefings
  for each row execute function private.set_updated_at();

drop trigger if exists briefings_enforce_immutability on public.briefings;
create trigger briefings_enforce_immutability
  before update on public.briefings
  for each row execute function private.enforce_briefing_immutability();

drop trigger if exists meetings_set_updated_at on public.meetings;
create trigger meetings_set_updated_at
  before update on public.meetings
  for each row execute function private.set_updated_at();

drop trigger if exists meetings_enforce_briefing_gate on public.meetings;
create trigger meetings_enforce_briefing_gate
  before insert on public.meetings
  for each row execute function private.enforce_meeting_briefing_gate();

drop trigger if exists final_deliverables_set_updated_at on public.final_deliverables;
create trigger final_deliverables_set_updated_at
  before update on public.final_deliverables
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS) E PERMISSÕES
-- -----------------------------------------------------------------------------
-- Nenhuma tabela de dados operacionais deve ficar acessível ao papel `anon`.
revoke all on public.profiles from anon;
revoke all on public.orders from anon;
revoke all on public.briefings from anon;
revoke all on public.meetings from anon;
revoke all on public.presentations from anon;
revoke all on public.revisions from anon;
revoke all on public.final_deliverables from anon;
revoke all on public.order_status_events from anon;

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.orders to authenticated;
grant select, insert, update on public.briefings to authenticated;
grant select, insert, update on public.meetings to authenticated;
grant select, insert, update, delete on public.presentations to authenticated;
grant select, insert on public.revisions to authenticated;
grant select, insert, update, delete on public.final_deliverables to authenticated;
grant select on public.order_status_events to authenticated;

alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.briefings enable row level security;
alter table public.meetings enable row level security;
alter table public.presentations enable row level security;
alter table public.revisions enable row level security;
alter table public.final_deliverables enable row level security;
alter table public.order_status_events enable row level security;

-- 7.1. Policies: profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (
    (select auth.uid()) = id
    or (select private.is_admin())
  );

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles
  for update
  to authenticated
  using (
    (select auth.uid()) = id
    or (select private.is_admin())
  )
  with check (
    (select auth.uid()) = id
    or (select private.is_admin())
  );

-- 7.2. Policies: orders
drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin"
  on public.orders
  for select
  to authenticated
  using (
    (select auth.uid()) = client_id
    or (select private.is_admin())
  );

drop policy if exists "orders_insert_admin_only" on public.orders;
create policy "orders_insert_admin_only"
  on public.orders
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "orders_update_admin_only" on public.orders;
create policy "orders_update_admin_only"
  on public.orders
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- 7.3. Policies: briefings
drop policy if exists "briefings_select_own_or_admin" on public.briefings;
create policy "briefings_select_own_or_admin"
  on public.briefings
  for select
  to authenticated
  using (
    (select private.owns_order(order_id))
    or (select private.is_admin())
  );

drop policy if exists "briefings_insert_admin_only" on public.briefings;
create policy "briefings_insert_admin_only"
  on public.briefings
  for insert
  to authenticated
  with check ((select private.is_admin()));

-- Cliente pode salvar rascunho enquanto status = 'draft'; admin pode atualizar se necessário
drop policy if exists "briefings_update_draft_owner_or_admin" on public.briefings;
create policy "briefings_update_draft_owner_or_admin"
  on public.briefings
  for update
  to authenticated
  using (
    ((select private.owns_order(order_id)) and status = 'draft')
    or (select private.is_admin())
  )
  with check (
    ((select private.owns_order(order_id)) and status = 'draft')
    or (select private.is_admin())
  );

-- 7.4. Policies: meetings
drop policy if exists "meetings_select_own_or_admin" on public.meetings;
create policy "meetings_select_own_or_admin"
  on public.meetings
  for select
  to authenticated
  using (
    (select private.owns_order(order_id))
    or (select private.is_admin())
  );

drop policy if exists "meetings_insert_admin_only" on public.meetings;
create policy "meetings_insert_admin_only"
  on public.meetings
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "meetings_update_admin_only" on public.meetings;
create policy "meetings_update_admin_only"
  on public.meetings
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- 7.5. Policies: presentations
drop policy if exists "presentations_select_own_or_admin" on public.presentations;
create policy "presentations_select_own_or_admin"
  on public.presentations
  for select
  to authenticated
  using (
    (select private.owns_order(order_id))
    or (select private.is_admin())
  );

drop policy if exists "presentations_insert_admin_only" on public.presentations;
create policy "presentations_insert_admin_only"
  on public.presentations
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "presentations_update_admin_only" on public.presentations;
create policy "presentations_update_admin_only"
  on public.presentations
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "presentations_delete_admin_only" on public.presentations;
create policy "presentations_delete_admin_only"
  on public.presentations
  for delete
  to authenticated
  using ((select private.is_admin()));

-- 7.6. Policies: revisions
drop policy if exists "revisions_select_own_or_admin" on public.revisions;
create policy "revisions_select_own_or_admin"
  on public.revisions
  for select
  to authenticated
  using (
    (select private.owns_order(order_id))
    or (select private.is_admin())
  );

drop policy if exists "revisions_insert_admin_only" on public.revisions;
create policy "revisions_insert_admin_only"
  on public.revisions
  for insert
  to authenticated
  with check ((select private.is_admin()));

-- 7.7. Policies: final_deliverables
-- Regra #8: cliente só enxerga metadados finais quando o pedido está completed
drop policy if exists "final_deliverables_select_completed_owner_or_admin" on public.final_deliverables;
create policy "final_deliverables_select_completed_owner_or_admin"
  on public.final_deliverables
  for select
  to authenticated
  using (
    (select private.can_download_final_package(order_id))
    or (select private.is_admin())
  );

drop policy if exists "final_deliverables_insert_admin_only" on public.final_deliverables;
create policy "final_deliverables_insert_admin_only"
  on public.final_deliverables
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "final_deliverables_update_admin_only" on public.final_deliverables;
create policy "final_deliverables_update_admin_only"
  on public.final_deliverables
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "final_deliverables_delete_admin_only" on public.final_deliverables;
create policy "final_deliverables_delete_admin_only"
  on public.final_deliverables
  for delete
  to authenticated
  using ((select private.is_admin()));

-- 7.8. Policies: order_status_events
drop policy if exists "order_status_events_select_own_or_admin" on public.order_status_events;
create policy "order_status_events_select_own_or_admin"
  on public.order_status_events
  for select
  to authenticated
  using (
    (select private.owns_order(order_id))
    or (select private.is_admin())
  );

-- -----------------------------------------------------------------------------
-- 8. SUPABASE STORAGE: BUCKETS PRIVADOS E POLÍTICAS RLS
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'briefing-uploads',
    'briefing-uploads',
    false,
    26214400, -- 25 MiB
    array[
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/svg+xml',
      'application/pdf',
      'application/postscript',
      'application/zip',
      'font/ttf',
      'font/otf',
      'font/woff2'
    ]
  ),
  (
    'stage-presentations',
    'stage-presentations',
    false,
    104857600, -- 100 MiB
    array['application/pdf']
  ),
  (
    'final-packages',
    'final-packages',
    false,
    524288000, -- 500 MiB
    array['application/zip', 'application/x-zip-compressed', 'application/pdf']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 8.1. Bucket `briefing-uploads` (path: /{order_id}/...)
-- Cliente pode ler arquivos do seu pedido e fazer upload/upsert/delete enquanto briefing = 'draft'
drop policy if exists "briefing_uploads_select" on storage.objects;
create policy "briefing_uploads_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'briefing-uploads'
    and (
      (select private.owns_order(private.try_parse_uuid((storage.foldername(name))[1])))
      or (select private.is_admin())
    )
  );

drop policy if exists "briefing_uploads_insert" on storage.objects;
create policy "briefing_uploads_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'briefing-uploads'
    and (
      (select private.can_edit_briefing_uploads(private.try_parse_uuid((storage.foldername(name))[1])))
      or (select private.is_admin())
    )
  );

drop policy if exists "briefing_uploads_update" on storage.objects;
create policy "briefing_uploads_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'briefing-uploads'
    and (
      (select private.can_edit_briefing_uploads(private.try_parse_uuid((storage.foldername(name))[1])))
      or (select private.is_admin())
    )
  )
  with check (
    bucket_id = 'briefing-uploads'
    and (
      (select private.can_edit_briefing_uploads(private.try_parse_uuid((storage.foldername(name))[1])))
      or (select private.is_admin())
    )
  );

drop policy if exists "briefing_uploads_delete" on storage.objects;
create policy "briefing_uploads_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'briefing-uploads'
    and (
      (select private.can_edit_briefing_uploads(private.try_parse_uuid((storage.foldername(name))[1])))
      or (select private.is_admin())
    )
  );

-- 8.2. Bucket `stage-presentations` (path: /{order_id}/v1.pdf, v2.pdf)
-- Cliente pode ler apresentações do seu pedido; apenas admin envia/substitui/exclui
drop policy if exists "stage_presentations_select" on storage.objects;
create policy "stage_presentations_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'stage-presentations'
    and (
      (select private.owns_order(private.try_parse_uuid((storage.foldername(name))[1])))
      or (select private.is_admin())
    )
  );

drop policy if exists "stage_presentations_admin_write" on storage.objects;
create policy "stage_presentations_admin_write"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'stage-presentations'
    and (select private.is_admin())
  );

drop policy if exists "stage_presentations_admin_update" on storage.objects;
create policy "stage_presentations_admin_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'stage-presentations'
    and (select private.is_admin())
  )
  with check (
    bucket_id = 'stage-presentations'
    and (select private.is_admin())
  );

drop policy if exists "stage_presentations_admin_delete" on storage.objects;
create policy "stage_presentations_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'stage-presentations'
    and (select private.is_admin())
  );

-- 8.3. Bucket `final-packages` (path: /{order_id}/norma-entrega-final.zip)
-- Regra #8: Cliente só pode baixar quando orders.status = 'completed'
drop policy if exists "final_packages_select" on storage.objects;
create policy "final_packages_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'final-packages'
    and (
      (select private.can_download_final_package(private.try_parse_uuid((storage.foldername(name))[1])))
      or (select private.is_admin())
    )
  );

drop policy if exists "final_packages_admin_insert" on storage.objects;
create policy "final_packages_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'final-packages'
    and (select private.is_admin())
  );

drop policy if exists "final_packages_admin_update" on storage.objects;
create policy "final_packages_admin_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'final-packages'
    and (select private.is_admin())
  )
  with check (
    bucket_id = 'final-packages'
    and (select private.is_admin())
  );

drop policy if exists "final_packages_admin_delete" on storage.objects;
create policy "final_packages_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'final-packages'
    and (select private.is_admin())
  );
