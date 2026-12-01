# Escenario de prueba con 60 sesiones

- Fecha de Lima, 29 de noviembre de 2026.
- Estado, escenario creado, cargado y ejecutado con el motor real.

## Cambios

`frontend/js/organizador.js` incorpora el generador reproducible `ejemploSesentaSesiones`. `frontend/index.html` lo ofrece como primera opción del selector. El JSON resultante sigue siendo editable desde la página.

La carga tiene 30 cursos con dos sesiones cada uno, 12 profesores y 8 aulas. Hay 51 sesiones de 120 minutos y 9 de 60 minutos, cinco días activos, jornada de 08:00 a 17:00, receso de 12:00 a 13:00, grupos compartidos, varias habilitaciones por curso y aulas de distintos edificios y pisos.

## Pendientes previstos

| Caso | Sesiones que deben quedar pendientes | Motivo |
| --- | --- | --- |
| Aula para 150 alumnos | 2 | H04, ninguna tiene capacidad suficiente. |
| Clínica equipada | 2 | H07, ese tipo de aula está ausente. |
| Profesor con franjas de media hora | 2 | H03, una sesión de dos horas no cabe en esas franjas. |
| Sección con dos sesiones y un único día disponible | 1 | H09, las dos sesiones de una sección requieren días distintos. |

Las restricciones hacen inevitables siete pendientes. Los demás cursos permiten ubicar sus sesiones en paralelo con profesores, aulas y grupos compatibles.

## Resultado de la primera ejecución

Se cargó desde el navegador y se ejecutó el trabajo 11 contra Haskell, SQLite y Prolog reales. Los horarios 41 a 44 tienen cada uno 53 sesiones asignadas, 7 pendientes y cero violaciones duras. El motor devolvió cuatro alternativas factibles y reportó 10030 ms. Las cuatro tienen costo blando 2186. Ese costo quedó sin demostrar óptimo dentro del presupuesto.

La primera versión tiene siete sesiones que empiezan juntas, el lunes a las 13:00, en aulas distintas. La cuadrícula mostró veinte celdas con varias sesiones, incluidas continuaciones. La interfaz explicó los siete pendientes con los códigos H04, H07, H03 y H09.

## Verificación

La revisión de sintaxis de JavaScript y las 18 pruebas existentes del frontend pasaron. Se consultaron por HTTP las cuatro versiones para confirmar la cobertura y las violaciones. Son datos ficticios destinados a probar el organizador.
