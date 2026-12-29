-- Descanso elegido por ejercicio, en segundos. NULL = el estándar de la persona; 0 = sin tiempo.
-- `rest_seconds` no sirve: lleva un valor por defecto que nadie eligió. Aditiva; no cambia filas.
alter table public.routine_day_exercises
  add column if not exists rest_timer_seconds smallint
  constraint routine_day_exercises_rest_timer_check
  check (rest_timer_seconds = 0 or rest_timer_seconds between 5 and 3600);
