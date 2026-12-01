# Grupos docentes, turnos y almuerzos

Fecha: 29 de noviembre de 2026, hora de Lima. Estas decisiones amplían el alcance docente del reporte anterior y aclaran el diseño original. Leer este archivo, `docs/ANTES_DE_DESARROLLAR.md` y `contracts/reglas.md` antes de desarrollar sobre el organizador.

## Acuerdos aprobados

El coordinador o los profesores indicarán los grupos en una etapa posterior. Para esta demo se asignan automáticamente y se guardan en la configuración del período. Se reparte la primera mitad de profesores, redondeada hacia arriba, a M y el resto a N. Dentro de cada turno se asigna la primera mitad, redondeada hacia arriba, a LMV y el resto a MJS. P y S se alternan dentro de cada turno, empezando por P. Así los sobrantes quedan en M, LMV y P.

- LMV enseña lunes, miércoles y viernes. MJS enseña martes, jueves y sábado.
- M/P: 08:00–18:00, almuerzo 12:00–12:30.
- M/S: 08:30–18:30, almuerzo 12:30–13:00.
- N/P: 18:00–22:00. N/S: 18:30–22:30.
- P/S también se aplica al turno nocturno, conforme a la tabla confirmada por el usuario.
- El almuerzo dura 30 minutos y una clase no puede atravesarlo. No hay receso global adicional.
- Las sesiones duran 60 minutos por defecto. El coordinador define su duración. La grilla de 30 minutos permite los inicios desplazados sin convertir las clases en sesiones de media hora.
- Se conserva la carga horaria al dividir sesiones. Las 60 sesiones anteriores sumaban 111 horas y se transformaron en 111 sesiones de una hora en el nuevo ejemplo. Los períodos anteriores no se transforman.
- La prioridad sigue siendo maximizar sesiones asignadas. No se exige asignar al menos una sesión a todos los profesores.

## Excepción del turno contrario

Primero se busca dentro del turno propio, reservando la mitad del presupuesto total. Si quedan pendientes, el tiempo restante se usa para una segunda búsqueda que admite M y N. Esta segunda fase solo sustituye a la primera si ubica más sesiones. Puede reorganizar sesiones automáticas para completar la carga pendiente. Los días LMV/MJS, el subgrupo P/S, sus almuerzos, la aprobación del curso y la disponibilidad efectiva del profesor se respetan en ambas fases.

Dentro de la fase ampliada se prioriza cobertura, menor cantidad de sesiones en turno contrario y costo blando. El número de sesiones en turno contrario no se suma al costo mostrado. Las alternativas devueltas tienen igual cobertura y conteo de turno contrario, ordenadas por costo. Las fijaciones y ediciones manuales retenidas son obligatorias y pueden mantener un turno contrario ya elegido por el coordinador. Si son incompatibles con disponibilidad o grupos, Haskell devuelve el conflicto.

Con un límite de tiempo, la comparación se hace contra la mejor cobertura encontrada en la primera fase. Un resultado factible no demuestra que no exista una combinación mejor en el turno propio o en la búsqueda ampliada. El costo S01 mantiene su fórmula anterior y cuenta el hueco entre clases, incluido el almuerzo si hay clases antes y después. S02 sigue en cero y S07 conserva su comportamiento.

## Contrato y persistencia

`Configuracion` incorpora `organizacionDocente`, opcional por compatibilidad. Cuando está activa, sus `profesores` contienen `profesorId`, `turno` M/N, `dias` LMV/MJS y `subgrupo` P/S. Sus `horarios` contienen las cuatro ventanas, con inicio, fin y recesos. `permitirTurnoContrario` vale true por defecto. Un profesor sin perfil en un período con organización activa no es candidato. Los grupos docentes son distintos de los grupos de alumnos.

La API permite leer y guardar estos datos por `/configuracion`. Se conservan también en la instantánea de cada horario. No se añadió todavía un menú de configuración para que profesor o coordinador elijan grupos. En la demo pueden editarse en el JSON del escenario. La nueva regla H11 identifica conflictos con grupos, ventanas y almuerzo. El valor predeterminado de `duracionMin` para crear una sesión es 60.

La migración `backend/migrations/0002_grupos_docentes.sql` amplía la grilla con 30 minutos y añade la tabla `organizacion_docente`. Conserva configuraciones, días, recesos y horarios anteriores. No se cambia la migración inicial.

El contrato del motor acepta `config.organizacionDocente` y admite `turnosContrarios` en cada solución. Haskell mantiene el costo blando como valor separado y valida nuevamente todas las ubicaciones. El motor usa una referencia de aula canónica en el modo docente para evitar alternativas que solo cambien un aula informativa. Se conservan las restricciones explícitas de aula cuando vienen en una fijación.

## Archivos para los siguientes desarrolladores

- Dominio: `backend/src/Domain/Tipos.hs`, `Domain/GruposDocentes.hs` y `Domain/Validador.hs`.
- Persistencia y API: `backend/src/Adapters/Sqlite/Codificacion.hs`, `Repositorio.hs`, `Administracion.hs`, `backend/src/Adapters/Api/Json.hs` y la nueva migración.
- Motor e integración: `prolog_engine/motor.pl`, `prolog_engine/tests/motor_tests.pl` y `backend/src/Adapters/Prolog/JSON.hs`.
- Contratos: `contracts/motor.schema.json`, `contracts/openapi.yaml`, `contracts/reglas.md` y `docs/solicitudes/2026-11-23_0040_M2_a_M1_contrato-del-motor.md`.
- Interfaz: `frontend/index.html`, `frontend/js/grupos-docentes.js`, `frontend/js/organizador.js` y `frontend/README.md`.

La responsabilidad del CRUD administrativo sigue en M3. Esta entrega amplía la configuración existente y el banco de pruebas del algoritmo. No implementa el menú administrativo futuro ni cambia las restricciones suspendidas de aulas, capacidad, equipos o grupos de alumnos. No se crearon ramas ni commits.

## Verificación

- Stack: 26 ejemplos Haskell y cero fallos, incluyendo persistencia/API, validación de grupos, almuerzos, disponibilidad aprobada, configuración inválida y duración predeterminada.
- Suite Prolog con pruebas de respaldo, respeto del turno propio, LMV/MJS, almuerzos P/S y sábado hasta las 22:30.
- Pruebas JavaScript de reparto con cantidades pares e impares y conservación de la carga al dividir sesiones, más las 18 pruebas existentes.
- Migración de la base anterior: se conservaron ocho configuraciones, 40 días configurados, un receso, 52 horarios y 859 asignaciones. `integrity_check` devolvió `ok` y `foreign_key_check` no encontró problemas.
- Prueba integrada de 111 sesiones: trabajo local 15, horarios 57–60. Cuatro versiones factibles con 105 asignadas, seis pendientes, cero conflictos, costo blando 210 y ninguna sesión en turno contrario. Tiempo del motor: 10015 ms, con límite de diez segundos y el pequeño margen de salida del proceso.
- Los seis pendientes son cuatro sesiones de Raúl Medina sin una franja suficiente y dos sesiones de Diana Fuentes que compiten por su disponibilidad limitada.
- Ejemplo Turno contrario para completar cursos: trabajo 14. Se asignaron las cinco sesiones, tres en turno contrario, tanto M→N como N→M, con cero pendientes y conflictos. Tiempo del motor: 6 ms. En el turno propio cabían únicamente dos.
- La interfaz muestra el reparto por profesor, las etiquetas de grupo y turno contrario, sábados y franjas de media hora hasta el cierre de las 22:30.

Los identificadores y tiempos corresponden a la base local de esta ejecución. Los informes de 60 sesiones y sus resultados anteriores conservan valor histórico y no describen este escenario actualizado.
