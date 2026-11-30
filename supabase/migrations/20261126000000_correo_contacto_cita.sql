
alter table public.appointments
  add column if not exists contact_email text;

comment on column public.appointments.contact_email is
  'Correo escrito al reservar la cita. Recibe la confirmación, los avisos y el recordatorio de esta cita (null en citas antiguas: se usa patients.email).';

-- =============================================================================
-- COMPROBACIÓN: reservar con un DNI ya registrado y otro correo →
--   select appointment_code, contact_email from public.appointments order by created_at desc limit 1;
-- contact_email es el correo escrito y la confirmación llega ahí.
-- =============================================================================
