CREATE TABLE politica_aulas (
  periodo_id INTEGER PRIMARY KEY REFERENCES configuraciones(periodo_id) ON DELETE CASCADE,
  datos_json TEXT NOT NULL
);
