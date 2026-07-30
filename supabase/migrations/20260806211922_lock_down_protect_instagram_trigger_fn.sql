-- Hueco detectado al verificar 20260802090500 contra produccion: su bloque 3
-- enumera ocho funciones de trigger pero omite protect_instagram_verification
-- (creada en 0039, que nunca tuvo fila en el ledger). Seguia con EXECUTE para
-- PUBLIC y anon.
--
-- Revocar EXECUTE no desactiva el trigger: el gestor lo valida una sola vez en
-- CREATE TRIGGER, no en cada disparo. Mismo patron que 0035 aplico sobre
-- _trigger_recompute_event_scores sin romper trg_workout_event_score.
revoke all on function public.protect_instagram_verification()
  from public, anon, authenticated;