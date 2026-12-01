# Alcance actual: disponibilidad y choques docentes

El usuario confirmó: «Sí, considerar solo disponibilidad y choques del profesor». Esta decisión aclara el alcance de la primera versión y prevalece sobre las restricciones anteriores del diseño y los reportes históricos.

## Reglas acordadas

- No hay recesos automáticos. La configuración inicial usa `recesos: []`. Solo se bloquean recesos indicados expresamente por el coordinador.
- La generación considera la disponibilidad aprobada para el curso y evita que un mismo profesor dicte sesiones solapadas.
- Se conserva la aprobación del profesor para dictar el curso. También se respetan jornada, días activos, duración y grilla temporal.
- Se suspenden H02 (cruce de aula), H04 (capacidad), H05 (cruce de grupo), H07 (tipo de aula) y H09 (sesiones de una sección en días distintos).
- Alumnos, aulas y equipamiento son informativos. Las referencias a aulas se conservan en el modelo y el contrato para compatibilidad, sin representar una planificación de aulas.
- S02, costo por desplazamiento entre aulas, vale cero. Siguen disponibles S01, huecos docentes, y S07, estabilidad respecto al horario base.
- Las fijaciones incompatibles con las reglas vigentes continúan devolviendo un conflicto para decisión del coordinador.

## Implementación

Haskell envía `config.soloDisponibilidadDocente: true` al motor. El esquema documenta este campo. Prolog aplica el alcance docente cuando está activo y conserva el modo histórico cuando se omite o vale false, para poder ejecutar las instancias anteriores.

El validador y el diagnóstico de pendientes Haskell aplican el alcance actual. La interfaz explica los datos informativos y oculta la selección de aula en el editor de asignaciones. Las tarjetas muestran el profesor y la hora. El ejemplo de 60 sesiones ya no configura el receso del mediodía.

Los casos de capacidad y equipamiento insuficientes dejan de ser casos imposibles. Los pendientes del ejemplo actualizado provienen de un seminario sin franjas de duración suficiente y de dos sesiones que compiten por la única franja de un mismo profesor.

Archivos principales: `backend/src/Domain/Validador.hs`, `backend/src/Adapters/Prolog/JSON.hs`, `prolog_engine/motor.pl`, `contracts/motor.schema.json`, `contracts/reglas.md`, `frontend/index.html` y `frontend/js/organizador.js`. La guía `docs/ANTES_DE_DESARROLLAR.md` enlaza este acuerdo. No se crearon ramas ni commits.

## Verificación

- Stack compiló el núcleo y la API. La suite Haskell terminó con 22 ejemplos y cero fallos.
- La suite Prolog terminó sin fallos, incluidas las nuevas pruebas de simultaneidad con profesores distintos y de choque docente con receso explícito.
- `node --check frontend/js/organizador.js` terminó correctamente.
- La demostración real HTML → Haskell → Prolog → SQLite generó cuatro versiones óptimas con 57 asignadas, tres pendientes, cero conflictos y costo blando cero. Trabajo local 13, horarios 49 a 52, tiempo del motor 503 ms.
- Dos pendientes muestran H03 por franjas insuficientes de Raúl Medina. El tercero muestra H01 por competencia entre sesiones de Diana Fuentes. La interfaz no muestra celdas de receso.

Los identificadores y el tiempo corresponden a esta base local. El reporte anterior de siete pendientes pertenece a las reglas previas. Para cargar los datos nuevos desde un navegador con un ejemplo guardado, vuelve a seleccionar el escenario de 60 sesiones y pulsa Cargar escenario.
