# Reglas del horario

Estado: borrador. Derivado de `DISENO_v3.md` y de las [reglas acordadas para M2](../docs/cambios/2026-11-23_0013_M2_dominio-y-reglas.md).

La etapa vigente, confirmada el 29 de noviembre, se centra en disponibilidad y cruces docentes. Haskell envía `config.soloDisponibilidadDocente = true` al motor. Los campos de aulas, capacidad, equipos, grupos y sección se conservan para compatibilidad de datos.

La ampliación más reciente añade la organización de profesores M/N, LMV/MJS y P/S mediante `organizacionDocente` en la configuración del período. Estos grupos docentes son distintos de los grupos de alumnos, que siguen siendo informativos.

Los horarios usan minutos desde medianoche e intervalos semiabiertos `[inicio, fin)`. Los días se numeran del 1 (lunes) al 7 (domingo). Toda clase empieza en la grilla que parte del inicio de la jornada.

## Reglas duras

| Código | Regla |
| --- | --- |
| H01 | Un profesor dicta como máximo una sesión en cada instante. |
| H02 | Suspendida en la etapa docente. La ocupación de aulas se gestionará después. |
| H03 | La sesión cabe completa en una franja aprobada para el profesor, curso y día. Si el profesor ya registró su disponibilidad general, la franja se acota por ella. Un cambio posterior de disponibilidad en una clase publicada genera una alerta y avisos a ambas partes. |
| H04 | Suspendida. El número de alumnos y la capacidad son informativos. |
| H05 | Suspendida. Los grupos de alumnos son informativos. |
| H06 | El coordinador habilitó al profesor para dictar el curso. |
| H07 | Suspendida. El tipo de aula y su equipamiento son informativos. |
| H08 | La sesión cae en un día activo, empieza en la grilla, dura un múltiplo positivo del turno y cabe en la jornada. Solo evita los recesos que el coordinador haya configurado explícitamente. Por defecto la lista está vacía. |
| H09 | Suspendida. Una sección puede tener varias sesiones el mismo día si el profesor tiene tiempo disponible. |
| H11 | Respeta el grupo docente: LMV (1, 3, 5) o MJS (2, 4, 6), ventanas M/N y almuerzo de P/S. Un profesor sin grupo en un período con organización activa no participa. |

H10 está retirado. El profesor define su disponibilidad y los límites de carga quedan fuera de la edición manual y de la generación. Los borradores permiten violaciones duras. Publicar exige cero violaciones y cero sesiones pendientes.

## Reglas blandas

- **S01** suma `pesoHueco × max(0, huecoMin − toleranciaHuecoMin)` por cada par de clases consecutivas del profesor en el día.
- **S02** vale cero en esta etapa porque las aulas, los pisos y los edificios son informativos.
- **S07** compara las asignaciones movibles de la base en una regeneración que conserva cambios. Si la nueva ubicación cambia de profesor, aula, día u hora, suma `pesoEstabilidad` una vez al profesor de la nueva ubicación. S07 vale cero para las ubicaciones retenidas y las sesiones pendientes. También vale cero cuando se genera desde cero, se descartan los cambios o se completa un horario.

El objetivo maximiza primero las sesiones ubicadas y luego minimiza la suma de S01, S02 y S07. Las alternativas se ordenan por ese costo y mantienen la cantidad de sesiones ubicadas de la primera versión. Una restricción parcial incompatible puede quedar pendiente. Las asignaciones que se conservaron completas son obligatorias.

## Turnos docentes y respaldo

| Turno | Subgrupo | Inicio | Fin | Almuerzo |
| --- | --- | --- | --- | --- |
| M | P | 08:00 | 18:00 | 12:00–12:30 |
| M | S | 08:30 | 18:30 | 12:30–13:00 |
| N | P | 18:00 | 22:00 | Ninguno |
| N | S | 18:30 | 22:30 | Ninguno |

La demo reparte por orden de profesores: primera mitad redondeada hacia arriba a M, resto a N. Dentro de cada turno asigna la primera mitad redondeada hacia arriba a LMV y el resto a MJS. Alterna P y S dentro de cada turno, empezando por P. Los sobrantes corresponden a M, LMV y P. Las asignaciones de grupos y los cuatro horarios se guardan por período y pueden modificarse vía configuración JSON. La interfaz administrativa para que profesor o coordinador los elijan queda para después.

Primero se busca usando el turno propio. Se reserva la mitad del presupuesto de tiempo para este intento. Si quedan pendientes, se usa el tiempo restante para intentar ambos turnos. Solo se acepta esta segunda fase si reduce los pendientes del resultado inicial. Se mantienen LMV/MJS y P/S, la disponibilidad aprobada y todos los conflictos docentes. Las asignaciones obligatorias previamente conservadas pueden mantener un turno contrario ya elegido por el coordinador.

En la fase ampliada se prioriza la cobertura, después la menor cantidad de sesiones en turno contrario y finalmente el costo blando. El conteo de turno contrario es un criterio interno, no se suma al costo blando mostrado. Las versiones devueltas mantienen la misma cobertura y el mismo conteo de turno contrario y se ordenan por costo. Si el tiempo impide probar el óptimo, el resultado es factible. La comparación entre fases usa la mejor cobertura encontrada dentro del presupuesto, no una prueba universal de que el turno propio sea insuficiente.

La grilla puede usar pasos de 30 minutos para admitir los inicios desplazados. Esto no reduce la duración de las clases: el valor predeterminado de una sesión nueva es 60 minutos. El ejemplo transforma sus 60 sesiones previas en 111 sesiones de una hora, conservando las 111 horas totales. Los almuerzos son bloqueos explícitos por grupo, sin receso global adicional. No se reintroduce H10 ni se exige dar al menos una sesión a cada profesor.

## Validación estructural

M2 distingue `ConfiguracionInvalida`, `IdentificadorInvalido`, `IdentificadorDuplicado`, `ReferenciaInvalida`, `DuracionInvalida` y `DisponibilidadInvalida` de las violaciones H01 a H09. Un horario generado contabiliza cada sesión exactamente una vez, como asignada o pendiente. Los diagnósticos de pendientes citan una regla cuando explica la situación y describen los demás casos con el contexto del curso y los profesores elegibles.
