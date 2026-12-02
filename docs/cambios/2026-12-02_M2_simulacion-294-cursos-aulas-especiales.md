# Simulación de 294 cursos con aulas especiales

Fecha: 2 de diciembre de 2026, hora de Lima. El usuario pidió duplicar los cursos y destinar aproximadamente el 10% a aulas especiales con cursos y profesores designados. Aclaró que puede haber clases simultáneas en aulas distintas, pero un aula ocupada por un profesor no puede asignarse a otro a la vez. No se desarrollan pantallas administrativas.

## Datos preparados

Se mantienen los 119 profesores y sus grupos M/N, LMV/MJS y P/S. Se conserva la disponibilidad del escenario aleatorio de semilla `30112026`. Se duplican los 147 cursos a 294, añadiendo una segunda oferta equivalente de cada curso. Sus 432 sesiones pasan a 864, todas de 60 minutos. Se amplía la habilitación de cada profesor con las ofertas duplicadas correspondientes.

29 de los 294 cursos se marcan como especiales: el entero más cercano al 10%, aproximadamente 9.86%. Quince requieren laboratorio y catorce sala de cómputo. Hay seis aulas normales, dos laboratorios y dos salas de cómputo. Cada curso especial tiene un profesor designado entre sus docentes habilitados y puede usar las dos aulas de su categoría. Los demás profesores habilitados para ese curso no pueden dictarlo en esas aulas sin el permiso específico.

El cargador conserva los profesores por ID, reutiliza los cursos originales y crea únicamente las 147 ofertas nuevas. Cada carga crea un período y sus sesiones y propuestas, sin eliminar las pruebas previas. El reparto continúa en 83 M / 36 N y 60 LMV / 59 MJS.

## Reglas y contrato

La configuración opcional `politicaAulas` contiene:

- `aulasDisponibles`: conjunto exacto de recursos del período. Excluye las aulas históricas de otras pruebas.
- `cursosEspeciales`: cursos que obligatoriamente deben usar aulas especiales.
- `aulasEspeciales`: aulas con permisos explícitos por pareja `{cursoId, profesorId}`.

Con esta política se activa H02 para impedir solapamientos en todas las aulas enumeradas, normales o especiales. H12 comprueba que la ubicación pertenezca al conjunto y que el curso y profesor tengan permiso para la especial. Un curso especial no puede pasar a una normal; uno ordinario tampoco puede ocupar una especial. La habilitación para el curso y la disponibilidad aprobada continúan siendo requisitos independientes.

El motor filtra profesores sin permiso al preparar los candidatos y comprueba de nuevo la pareja al seleccionar el aula. Reserva todos los turnos que ocupa la sesión. Haskell aplica las mismas reglas, rechaza salidas incompatibles y diagnostica los pendientes. Las asignaciones conservadas incompatibles se devuelven como conflicto para decisión del coordinador.

La política falta o es null en los ejemplos anteriores, que mantienen su comportamiento previo. H04, H05, H07 y H09 siguen suspendidas en el modo docente, H10 está retirado y S02 sigue en cero. No se calculan restricciones de capacidad, alumnos o equipamiento individual. La categoría especial se controla mediante las designaciones, no por una comparación general de la etiqueta de tipo del aula.

La prioridad continúa siendo sesiones asignadas, menor uso del turno contrario y costo blando. Se conserva el intento inicial del turno propio y el uso del contrario únicamente si mejora la cobertura encontrada. La nueva restricción de aula no cambia ese orden.

## Persistencia e interfaz

La migración `backend/migrations/0003_politica_aulas.sql` añade la política por período como JSON en SQLite. También se incluye en la instantánea de cada horario. El contrato de configuración y el JSON del motor documentan sus campos, y el catálogo de reglas incorpora H12 y la activación condicional de H02.

La interfaz muestra el aula en las tarjetas cuando esta política está activa y permite consultar las parejas designadas por laboratorio y sala de cómputo. No se añadió un formulario para configurar permisos: se prepararon directamente en los datos de simulación.

## Archivos que deben leer los siguientes desarrolladores

- `backend/src/Domain/Tipos.hs`, `Domain/AulasEspeciales.hs` y `Domain/Validador.hs`: política y reglas.
- `backend/src/Adapters/Sqlite/Codificacion.hs`, `Repositorio.hs`, `Administracion.hs` y la migración 0003: JSON y persistencia.
- `backend/src/Adapters/Prolog/JSON.hs`, `prolog_engine/motor.pl` y `prolog_engine/tests/motor_tests.pl`: integración y candidatos con permisos.
- `contracts/motor.schema.json`, `contracts/openapi.yaml`, `contracts/reglas.md` y la solicitud histórica de M2 a M1: contrato actualizado.
- `frontend/js/escenario-aulas-especiales.js`, `frontend/js/organizador.js` y `frontend/data/prueba-294-cursos-aulas-especiales.json`: generador, carga y datos completos.
- `frontend/tests/aulas-especiales.js` y `frontend/tests/auditar-aulas-demo.py`: comprobaciones de datos y auditoría de un trabajo real.

En el archivo del escenario, `reglasAulas` usa índices de base cero de las listas de aulas, cursos y profesores. El cargador los convierte a IDs reales antes de guardar `politicaAulas`. No deben enviarse esos índices como si fueran IDs de la API.

El CRUD administrativo sigue siendo responsabilidad de M3 y permanece fuera del foco de esta entrega. No se crearon ramas ni commits.

## Resultado de las pruebas

- Stack: 28 ejemplos Haskell y cero fallos. Incluye persistencia de la política y su instantánea, detección de cruces H02 y permisos H12, aun cuando el profesor está habilitado para el curso.
- Suite Prolog sin fallos, con pruebas de aulas exclusivas, exclusión de aulas históricas, ubicación obligatoria de cursos especiales y rechazo de profesores sin permiso. Los casos anteriores de disponibilidad, almuerzos y fijaciones también pasaron.
- Las pruebas JavaScript verificaron 294 cursos, 864 sesiones, los 119 profesores originales, 29 cursos especiales, diez aulas y permisos válidos. También pasaron las pruebas de datos anteriores.
- Trabajo real 20, horarios 77–80: cuatro versiones factibles de 461 asignadas, 403 pendientes, cero conflictos y costo blando 20220. Tiempo del motor: 10075 ms con presupuesto de diez segundos. La primera utiliza 202 sesiones en turno contrario.
- Se asignaron 81 de las 83 sesiones especiales: 42 en laboratorios y 39 en salas de cómputo. Las otras 380 asignadas usan aulas normales.
- En la primera versión hay 148 pendientes H01, 48 H02 y 207 con competencia entre varios recursos. El diagnóstico describe la solución encontrada; no demuestra que todos sean inevitables.
- La auditoría independiente de las cuatro versiones comprobó cobertura exacta de las 864 sesiones, ausencia de solapamientos de aula y profesor, exclusión de aulas ajenas al período y permisos correctos de todas las asignaciones especiales.
- SQLite conservó sus 408 profesores. El catálogo creció de 551 a 698 cursos, exactamente 147 nuevos. Los IDs de profesores coinciden con el escenario anterior. Los horarios pasaron de 76 a 80. Integridad y claves foráneas correctas.

Los IDs, cantidades globales de la base y tiempos corresponden a esta ejecución local. Las versiones son factibles, sin prueba de optimalidad dentro del límite de tiempo.
