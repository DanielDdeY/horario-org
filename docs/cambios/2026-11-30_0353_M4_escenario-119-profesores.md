# Escenario de 119 profesores

Fecha: 30 de noviembre de 2026, hora de Lima. Se amplían los datos de prueba solicitados por el usuario. Las reglas de generación, disponibilidad, turnos, días y almuerzos permanecen vigentes.

## Composición y reparto

El nuevo escenario predeterminado contiene 119 profesores, 147 cursos, 432 sesiones de 60 minutos y ocho aulas informativas. Parte del ejemplo de 12 profesores y 111 sesiones, conserva los nombres originales y las horas de sus 30 cursos y añade 107 profesores con nuevos cursos. Regenera la disponibilidad de todos los profesores para este conjunto de datos. Los dos cursos que antes representaban imposibilidades se presentan ahora como Seminario de investigación y Taller de integración, con sus horas intactas y docentes alternativos aprobados.

| Turno | LMV | MJS | Total |
| --- | ---: | ---: | ---: |
| M | 42 | 41 | 83 |
| N | 18 | 18 | 36 |
| Total | 60 | 59 | 119 |

Se redondea el 70% de 119 al entero más cercano: 83 profesores M, aproximadamente 69.75%, y 36 N. La división por días deja el sobrante en LMV, como se acordó previamente. P y S se alternan dentro de cada turno. Esta proporción es específica de este escenario y no reemplaza el reparto equilibrado de los ejemplos anteriores.

## Disponibilidades aleatorias

El generador usa la semilla `1192026`, registrada en `prueba.semilla`, para reproducir exactamente los mismos datos al investigar resultados. Acepta otra semilla mediante su función `crear(base, semilla)` para preparar variantes. Modificar el campo informativo de semilla en un JSON ya generado no recalcula las franjas.

Las franjas respetan los días LMV/MJS y las ventanas y almuerzos P/S. Se eligen días, inicios y duraciones de manera seudoaleatoria en pasos de 30 minutos. Se garantiza al menos un día de solo dos horas para cada profesor. Hay 46 profesores sin disponibilidad en al menos uno de los días de su grupo. Algunos tienen también una franja en el turno contrario, conservando el comportamiento de respaldo del motor.

Estos son datos sintéticos de disponibilidad, no ubicaciones asignadas de antemano. El algoritmo sigue eligiendo profesor, día y hora entre candidatos aprobados. Los cursos originales tienen profesores alternativos para que la carga se pueda redistribuir.

## Diez casos de conflicto

Se incluyen diez profesores distintos, siete M y tres N, cada uno con dos cursos exclusivos que requieren tres horas en total y una sola franja semanal de dos horas. Cada caso obliga a dejar al menos una sesión pendiente por H01. No hay profesores alternativos habilitados para esos cursos y no tienen una franja de respaldo que elimine el caso.

La lista `prueba.conflictos` identifica el profesor, los dos cursos y la franja de cada caso. `profesorIndice` y `cursosIndices` son índices de base cero del archivo del escenario, no IDs de SQLite. Los IDs reales se crean al cargar la prueba. No se introducen asignaciones inválidas ni se permite que un profesor dicte dos clases a la vez.

## Archivos

- `frontend/js/escenario-masivo.js`: generador puro y reproducible del escenario.
- `frontend/data/prueba-119-profesores.json`: instantánea completa de profesores, cursos, disponibilidad y casos de conflicto.
- `frontend/js/organizador.js`: selector del ejemplo, progreso de carga y resumen de proporciones y conflictos. Conserva los metadatos del escenario en el almacenamiento local de la demo.
- `frontend/index.html`: nuevo escenario predeterminado, manteniendo las opciones anteriores.
- `frontend/tests/escenario-masivo.js`: verifica composición, cuotas, duración, franjas válidas, exclusividad y déficit de los diez casos, conservación de las 111 horas originales y reproducción por semilla.
- `frontend/README.md` y `docs/ANTES_DE_DESARROLLAR.md`: instrucciones actualizadas.

Cada carga crea un período independiente en la base local. No se eliminan los datos de las pruebas anteriores. No se modificó el motor ni se crearon ramas o commits.

## Resultado de la verificación

La prueba JavaScript comprobó los 119 profesores, las proporciones exactas, los 46 profesores con algún día sin disponibilidad, los días de dos horas, las 432 sesiones y los diez déficits intencionales. También comprobó que cambiar la semilla cambia las disponibilidades.

La demostración HTML → Haskell → Prolog → SQLite produjo el trabajo local 16, con horarios 61 a 64. Se solicitaron cuatro versiones y se mostraron cuatro versiones factibles. La primera ubicó 422 sesiones, dejó exactamente diez pendientes H01, presentó cero conflictos y costo blando cero. No utilizó el turno contrario. El tiempo del motor fue 10032 ms con presupuesto de diez segundos. Los diez pendientes corresponden a los casos preparados. Los identificadores y el tiempo pertenecen a esta base local.
