-- =============================================================================
-- Registro de pacientes desde el panel («Nuevo paciente»).
--
-- Hasta ahora un paciente solo se creaba al reservar (Edge Function con
-- service_role) y solo se veía si tenía una cita visible
-- (patients_select_via_visible_appointments). Un paciente registrado sin cita
-- no lo veía nadie.
--
-- registered_branch_id: sede donde se registró desde el panel (null en los
-- pacientes creados al reservar, que se siguen viendo por sus citas).
--   admin_global → registra en cualquier sede y ve a todos los pacientes.
--   admin_sede   → registra en su sede y ve a los registrados en ella, además
--                  de los que tienen citas en su sede (como antes).
--   profesionales y técnica → sin cambios.
--
-- Se puede correr dos veces sin error.
-- =============================================================================

alter table public.patients
  add column if not exists registered_branch_id uuid references public.branches (id) on delete set null;

comment on column public.patients.registered_branch_id is
  'Sede donde se registró el paciente desde el panel («Nuevo paciente»). Null si se creó al reservar.';

create index if not exists patients_registered_branch_id_idx
  on public.patients (registered_branch_id);

-- Lectura: admin_global ve a todos; admin_sede, a los registrados en su sede.
-- Se suma (OR) a patients_select_via_visible_appointments.
drop policy if exists patients_select_admin_registered on public.patients;
create policy patients_select_admin_registered
  on public.patients for select
  to authenticated
  using (
    (select public.is_admin_global())
    or (
      (select public.current_user_role()) = 'admin_sede'
      and registered_branch_id = any ((select public.my_branch_ids()))
    )
  );

-- Alta: admin_global en cualquier sede; admin_sede solo en la suya. Se suma
-- (OR) a patients_write_admin_global.
drop policy if exists patients_insert_admin_sede on public.patients;
create policy patients_insert_admin_sede
  on public.patients for insert
  to authenticated
  with check (
    (select public.current_user_role()) = 'admin_sede'
    and registered_branch_id = any ((select public.my_branch_ids()))
  );

-- =============================================================================
-- COMPROBACIÓN MANUAL (SQL Editor). Antes de correrla, revisa que la tabla
-- tenga las columnas que usa el panel:
--   select column_name from information_schema.columns
--   where table_schema = 'public' and table_name = 'patients'
--   order by column_name;
--   → debe incluir address, birth_date, history_number y registered_branch_id.
--
-- a) Políticas creadas:
--   select policyname, cmd from pg_policies
--   where schemaname = 'public' and tablename = 'patients' order by policyname;
--   → patients_insert_admin_sede (INSERT), patients_select_admin_registered
--     (SELECT), además de las tres de antes.
-- b) En la app, como admin de sede: Pacientes → «Nuevo paciente» → registrar
--    un DNI nuevo. Aparece en la lista con «Sin cita programada».
-- c) Como admin global: el mismo paciente aparece en su lista.
-- d) Como especialista u odontóloga de esa sede: no aparece (no tiene citas
--    con ella).
-- e) Registrar de nuevo el mismo DNI → «Ya hay un paciente registrado con ese
--    DNI…».
-- =============================================================================
