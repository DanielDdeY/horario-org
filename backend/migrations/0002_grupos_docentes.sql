-- Conserva configuraciones e hijos al ampliar la grilla con pasos de 30 minutos.
CREATE TEMP TABLE dias_respaldo AS SELECT * FROM configuracion_dias;
CREATE TEMP TABLE recesos_respaldo AS SELECT * FROM configuracion_recesos;
CREATE TABLE configuraciones_nueva (
  periodo_id INTEGER PRIMARY KEY CHECK (periodo_id > 0),
  inicio_dia_min INTEGER NOT NULL CHECK (inicio_dia_min BETWEEN 0 AND 1440),
  fin_dia_min INTEGER NOT NULL CHECK (fin_dia_min BETWEEN 0 AND 1440),
  turno_min INTEGER NOT NULL CHECK (turno_min IN (30, 45, 50, 60, 90)),
  peso_hueco INTEGER NOT NULL,
  peso_piso INTEGER NOT NULL,
  peso_edificio INTEGER NOT NULL,
  peso_estabilidad INTEGER NOT NULL,
  tolerancia_hueco_min INTEGER NOT NULL DEFAULT 0,
  consecutivo_max_min INTEGER NOT NULL DEFAULT 30,
  timeout_seg INTEGER NOT NULL
);
INSERT INTO configuraciones_nueva SELECT * FROM configuraciones;
DROP TABLE configuraciones;
ALTER TABLE configuraciones_nueva RENAME TO configuraciones;
INSERT INTO configuracion_dias SELECT * FROM dias_respaldo;
INSERT INTO configuracion_recesos SELECT * FROM recesos_respaldo;
DROP TABLE dias_respaldo;
DROP TABLE recesos_respaldo;
CREATE TABLE organizacion_docente (
  periodo_id INTEGER PRIMARY KEY REFERENCES configuraciones(periodo_id) ON DELETE CASCADE,
  datos_json TEXT NOT NULL
);
