-- 004: cerrar la API automática de Supabase (ADR-054).
-- Supabase publica el esquema public por su Data API (PostgREST) con la clave
-- anónima. praev no usa esa API: la app y los scripts entran por Postgres con el
-- rol dueño de las tablas, al que RLS no se aplica. Activar RLS sin políticas
-- deja a los roles anon y authenticated sin filas que leer ni escribir.
-- En un Postgres sin esos roles (local, PGlite) solo activa RLS y no cambia nada.
-- schema_migrations la crea y la cierra el migrador (src/server/db/migrations.ts).
ALTER TABLE deployments ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE actors ENABLE ROW LEVEL SECURITY;
ALTER TABLE thesis_payloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE baselines ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE resolution_payloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE resolutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tx_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE chain_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
