-- =============================================================================
-- Permiso sobre la secuencia del N.º de historia.
--
-- 20261126100000_sprint4_reportes creó patients_history_number_seq y la puso
-- como default de patients.history_number, pero no dio permiso de usarla. En
-- producción ni service_role ni authenticated tenían USAGE, así que todo alta
-- de paciente fallaba con "permission denied for sequence":
--   - la reserva pública (create-public-appointment, con service_role) →
--     «No se pudo registrar el paciente.» con todo DNI nuevo;
--   - «Nuevo paciente» del panel (authenticated).
--
-- USAGE permite nextval (el default de la columna). anon no lo necesita: el
-- paciente solo escribe a través de las Edge Functions.
--
-- Se puede correr dos veces sin error.
-- =============================================================================

grant usage, select on sequence public.patients_history_number_seq to service_role;
grant usage, select on sequence public.patients_history_number_seq to authenticated;

-- =============================================================================
-- COMPROBACIÓN (SQL Editor):
--   select
--     has_sequence_privilege('service_role',  'public.patients_history_number_seq', 'USAGE') as service_role,
--     has_sequence_privilege('authenticated', 'public.patients_history_number_seq', 'USAGE') as authenticated;
--   → true | true
-- Después, en la web pública, reservar con un DNI que no exista: la cita se
-- crea y el paciente aparece en Pacientes con su N.º de historia.
-- =============================================================================
