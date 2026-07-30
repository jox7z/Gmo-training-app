-- Día de la semana asignado a cada día de rutina (0 = lunes … 6 = domingo).
-- NULL = sin asignar: la app conserva la rotación por historial.
-- Aditiva y compatible con clientes anteriores.
alter table public.routine_days
  add column if not exists weekday smallint
  check (weekday between 0 and 6);
