-- Una sesión de rutina puede tocar varios días: "Upper" lunes y jueves, sin copias A y B.
-- NULL = sin días asignados. `weekday` se conserva con el primero de la lista
-- para las versiones anteriores de la app. Aditiva; no cambia filas.
alter table public.routine_days
  add column if not exists weekdays smallint[]
  constraint routine_days_weekdays_check check (
    cardinality(weekdays) between 1 and 7
    and weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
  );
