# Motor de horarios M1

Desde la raíz del repositorio, con SWI-Prolog 9.x en el PATH:

```sh
swipl -q -f none -s prolog_engine/main.pl < contracts/ejemplos/m2_versiones_entrada.json
```

En PowerShell usa `Get-Content -Raw contracts/ejemplos/m2_versiones_entrada.json | swipl -q -f none -s prolog_engine/main.pl`. El proceso lee un documento JSON UTF-8 hasta EOF y escribe un solo JSON UTF-8 con salto de línea en stdout. Sale con código 0 cuando pudo emitir una respuesta, incluso con `estado: "error"`. Un código distinto de 0 indica un fallo del proceso o de escritura. Los diagnósticos del runtime salen por stderr.

Para iniciar el servidor desde otro directorio, configura `HORARIO_MOTOR_DIR` con la ruta absoluta a la raíz del repositorio. Usa `HORARIO_MOTOR_ARGS="-q -f none -s prolog_engine/main.pl"` y `HORARIO_SWIPL` con el ejecutable cuando esté fuera del PATH.

## Reglas y búsqueda

La simulación de aulas usa `config.politicaAulas`. Limita el dominio al conjunto de aulas del período, reserva cada aula para evitar solapamientos H02 y aplica H12 a los permisos explícitos de curso y profesor en las aulas especiales. Los cursos especiales no admiten aulas normales, y los ordinarios no admiten especiales. La habilitación y disponibilidad del profesor siguen siendo necesarias. Sin esta política se conserva el modo docente anterior. Consulta el [reporte de 294 cursos](../docs/cambios/2026-12-02_M2_simulacion-294-cursos-aulas-especiales.md).

La ampliación de grupos se documenta en el [reporte de turnos y almuerzos](../docs/cambios/2026-11-29_1828_M2_grupos-turnos-y-almuerzo.md). `config.organizacionDocente` contiene perfiles por profesor y cuatro ventanas M/N × P/S. Se filtran los candidatos por LMV/MJS, ventana y almuerzo, manteniendo la disponibilidad aprobada. La grilla admite 30 minutos con clases de 60 minutos por defecto. Una primera búsqueda usa el turno propio con la mitad del presupuesto. Si quedan pendientes, el tiempo restante se dedica a ambos turnos. Solo se acepta la ampliación cuando reduce pendientes respecto al primer intento. Las fijas obligatorias ya conservadas se mantienen en ambas fases. El tiempo total comprende las dos fases.

En la fase ampliada la prioridad es cobertura, menor número de sesiones en turno contrario y costo blando. `turnosContrarios` informa el conteo interno de cada solución y no aumenta su campo `costo`. Las versiones mantienen igual cobertura y conteo de turno contrario, ordenadas por costo. Sin política de aulas, el modo docente selecciona un aula informativa canónica para evitar variantes que difieran únicamente por el aula. Con política se exploran las aulas permitidas porque su ocupación es un recurso real. Si una restricción indica un aula, se conserva esa referencia.

La etapa actual usa `config.soloDisponibilidadDocente: true`, enviado por Haskell. Su base restringe por disponibilidad aprobada y choques del profesor, conservando la habilitación para el curso y la validez de jornada, duración y turno. La organización docente añade las restricciones descritas arriba. No restringe por capacidad, tipo, equipamiento o cruce de aulas, grupos de alumnos ni separación de sesiones de una sección por días. S02 vale cero. Los recesos globales empiezan vacíos y solo se aplican cuando el coordinador los configura. Los almuerzos solicitados se guardan por grupo. Consulta el [reporte previo del alcance docente](../docs/cambios/2026-11-29_1754_M2_disponibilidad-docente.md).

Al omitir ese campo o enviarlo como false se conserva el modo histórico H01 a H09 para las instancias de referencia anteriores. Las franjas corresponden a cada profesor, curso y día. H10 fue retirado por los acuerdos del equipo. Una fija obligatoria se trata como una asignación completa. Si se asigna una sesión con una restricción parcial, respeta todos los campos indicados. S07 cobra un cambio de ubicación únicamente a las sesiones movibles con una previa que sí quedan asignadas.

El dominio CLP(FD) de cada sesión contiene las combinaciones válidas de profesor, día y turno y un dominio separado de aulas. La búsqueda recorre primero las fijas obligatorias y después las sesiones con menos opciones. Un índice registra los turnos ocupados por profesor, aula y grupo, y los días ocupados por sección. Los minutos de inicio se calculan desde la hora inicial de la jornada.

La búsqueda acota el objetivo `M × pendientes + costo blando` y guarda hasta `maxVersiones` soluciones distintas con la menor cantidad de pendientes vista. M es uno más que la cota del costo de todas las sesiones. El costo blando usa pares consecutivos para S01 y S02 y se devuelve sin el término de pendientes. Los empates conservan el orden de descubrimiento. El orden es reproducible. El tiempo medido y las soluciones alcanzadas antes de un corte pueden variar entre ejecuciones.

Una respuesta exitosa siempre contiene `versiones`. El lote es `optimo` cuando la búsqueda completa o su cota prueban el resultado. Si vence el presupuesto y ya hay candidatos, el lote sale `factible` y conserva como `optimo` cada candidato que haya alcanzado la cota global. Sin candidatos devuelve `timeout`. Una entrada ilegible o unas fijas obligatorias inviables devuelven `error` con `mensaje` y `tiempoMs`, conforme al acuerdo de M2. El borrador del esquema aún excluye `tiempoMs` de la rama de error.

## Pruebas

```sh
swipl -q -f none -s prolog_engine/tests/motor_tests.pl -g run_tests -t halt
```

La suite ejecuta el proceso para cada par dorado de `contracts/ejemplos/`. Verifica por separado H01 a H09 en el modo histórico, fijas, cobertura, puntaje, orden de las alternativas y la respuesta ante una entrada rota. También verifica que el modo docente permita simultaneidad de profesores distintos en una misma aula, grupo y sección, ignore capacidad y tipo de aula, y conserve el choque docente y los recesos explícitos.

## Spike de viabilidad

```sh
python prolog_engine/spike.py --sesiones-por-seccion 1 --timeout 5 | swipl -q -f none -s prolog_engine/main.pl
python prolog_engine/spike.py --sesiones-por-seccion 2 --timeout 5 | swipl -q -f none -s prolog_engine/main.pl
```

Cada instancia tiene 400 secciones, 60 aulas, 150 profesores, cinco días de 15 turnos, un receso, franjas escalonadas, cohortes y dos tipos de aula. Se midió el tiempo reportado por el motor, el tiempo de pared del proceso y el pico de memoria residente con `PeakWorkingSet64` muestreado cada 20 ms en Windows, usando SWI-Prolog 9.2.9.

| Sesiones | Ubicadas | Versiones | Estado | Motor | Proceso | Pico residente |
| ---: | ---: | ---: | --- | ---: | ---: | ---: |
| 400 | 400 | 4 | `factible` | 5.033 s | 5.414 s | 89.39 MiB |
| 800 | 800 | 4 | `factible` | 5.048 s | 5.414 s | 162.42 MiB |

En ambas instancias se ubicaron todas las sesiones. El óptimo de costo blando quedó sin demostrar dentro del presupuesto.
