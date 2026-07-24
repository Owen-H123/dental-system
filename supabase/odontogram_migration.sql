-- Migración: tabla `odontograms` (payload completo del módulo de odontograma)
-- Ejecutar en Supabase Dashboard → SQL Editor
--
-- Reemplaza el modelo anterior por-diente: el módulo React exporta un JSON
-- completo (dientes, superficies, diagnósticos, notas) que se guarda como JSONB,
-- una fila por paciente.

create table if not exists public.odontograms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, patient_id)
);

alter table public.odontograms enable row level security;

drop policy if exists "odontograms_select_own" on public.odontograms;
create policy "odontograms_select_own" on public.odontograms
  for select using (auth.uid() = user_id);

drop policy if exists "odontograms_insert_own" on public.odontograms;
create policy "odontograms_insert_own" on public.odontograms
  for insert with check (auth.uid() = user_id);

drop policy if exists "odontograms_update_own" on public.odontograms;
create policy "odontograms_update_own" on public.odontograms
  for update using (auth.uid() = user_id);

drop policy if exists "odontograms_delete_own" on public.odontograms;
create policy "odontograms_delete_own" on public.odontograms
  for delete using (auth.uid() = user_id);

create index if not exists odontograms_patient_idx on public.odontograms (patient_id);
