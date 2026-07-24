-- ============================================================
-- DentalPro — Migración completa (SaaS multiusuario con RLS)
-- Ejecutar en: Supabase Dashboard → SQL Editor → Run
-- Es idempotente: se puede ejecutar más de una vez sin romper nada.
-- ============================================================

-- Trigger genérico para mantener updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── 1. patients ─────────────────────────────────────────────
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null,
  apellido text not null default '',
  dni text,
  telefono text,
  email text,
  fecha_nacimiento date,
  direccion text,
  sexo text,
  alergias text,
  medicamentos text,
  observaciones text,
  foto_url text,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- DNI único por usuario (solo cuando hay DNI)
create unique index if not exists patients_user_dni_uniq
  on public.patients (user_id, dni) where dni is not null and dni <> '';
create index if not exists patients_user_idx on public.patients (user_id);

-- ── 2. appointments ─────────────────────────────────────────
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  date timestamptz not null,
  status text not null default 'pendiente',
  notes text,
  duration_minutes int not null default 30,
  reminder_sent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists appointments_user_idx on public.appointments (user_id);
create index if not exists appointments_patient_idx on public.appointments (patient_id);
create index if not exists appointments_date_idx on public.appointments (date);

-- ── 3. treatments ───────────────────────────────────────────
create table if not exists public.treatments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  title text not null,
  description text,
  total_amount numeric(10,2) not null default 0,
  paid_amount numeric(10,2) not null default 0,
  remaining_amount numeric(10,2) generated always as (total_amount - paid_amount) stored,
  status text not null default 'pendiente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists treatments_user_idx on public.treatments (user_id);
create index if not exists treatments_patient_idx on public.treatments (patient_id);

-- ── 4. payment_history ──────────────────────────────────────
create table if not exists public.payment_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  treatment_id uuid not null references public.treatments (id) on delete cascade,
  amount numeric(10,2) not null,
  date date not null default current_date,
  note text,
  payment_method text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payment_history_user_idx on public.payment_history (user_id);
create index if not exists payment_history_treatment_idx on public.payment_history (treatment_id);
create index if not exists payment_history_date_idx on public.payment_history (date);

-- ── 5. clinical_history ─────────────────────────────────────
create table if not exists public.clinical_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  motivo_consulta text,
  diagnostico text,
  evolucion text,
  observaciones text,
  tratamiento text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists clinical_history_user_idx on public.clinical_history (user_id);
create index if not exists clinical_history_patient_idx on public.clinical_history (patient_id);

-- ── 6. odontograms ──────────────────────────────────────────
create table if not exists public.odontograms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, patient_id)
);

create index if not exists odontograms_patient_idx on public.odontograms (patient_id);

-- ── 7. patient_files ────────────────────────────────────────
create table if not exists public.patient_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  treatment_id uuid references public.treatments (id) on delete set null,
  file_url text not null,
  file_type text,
  file_name text,
  created_at timestamptz not null default now()
);

create index if not exists patient_files_user_idx on public.patient_files (user_id);
create index if not exists patient_files_patient_idx on public.patient_files (patient_id);

-- ── RLS: cada usuario solo ve y toca SUS datos ──────────────
do $$
declare t text;
begin
  foreach t in array array[
    'patients','appointments','treatments','payment_history',
    'clinical_history','odontograms','patient_files'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s_own" on public.%I', t, t);
    execute format(
      'create policy "%s_own" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t, t
    );
  end loop;
end $$;

-- ── Triggers updated_at ─────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'patients','appointments','treatments','payment_history',
    'clinical_history','odontograms'
  ] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t
    );
  end loop;
end $$;
