# Otro escenario con disponibilidad totalmente aleatoria

Fecha: 30 de noviembre de 2026, hora de Lima. El usuario pidió otro escenario con los mismos profesores y horarios totalmente aleatorios para observar el reparto del organizador.

## Datos y reglas

Se conservan los 119 profesores, sus grupos, los 147 cursos, sus habilitaciones y las 432 sesiones de una hora. El reparto sigue en 83 M y 36 N, con 60 LMV y 59 MJS. Se sortean otra vez todas las franjas de disponibilidad. No se fijan asignaciones de antemano. La generación de ubicaciones sigue a cargo del motor real y respeta las reglas existentes.

Esta variante no impone diez conflictos ni garantiza un día de dos horas a cada profesor. Por cada día de su grupo y cada turno se sortean entre cero y dos intervalos, con inicios en pasos de 30 minutos y duración entre 30 minutos y cuatro horas, acotada por la ventana y el almuerzo. Se fusionan los intervalos contiguos o solapados. Se admiten franjas tanto en el turno propio como en el contrario. El motor mantiene la condición de usar el turno contrario solo si mejora la cobertura del intento inicial.

La semilla inicial `30112026` produjo 41 profesores sin disponibilidad en algún día de su grupo y 30 con algún día de exactamente dos horas disponibles. Ninguno quedó sin disponibilidad durante toda la semana en esta semilla. Otra semilla puede dar cantidades y resultados diferentes. Las sesiones siguen durando 60 minutos, aunque una franja disponible pueda medir solo 30.

Los cursos antes llamados Conflicto mantienen sus nombres y códigos porque se reutiliza el catálogo, pero sus profesores ya no están sujetos a la franja insuficiente preparada del ejemplo anterior. Los pendientes de esta prueba provienen del nuevo sorteo.

## Reutilización y controles

El cargador reutiliza profesores y cursos por ID. Primero busca un catálogo compatible en el estado de la demo. Si no está, busca en la API una categoría que contenga los mismos nombres y códigos. Si aún no existe ese catálogo, indica cargar primero la opción de 119 profesores con diez conflictos. No crea otros 119 profesores para la variante aleatoria.

Cada carga crea un período y sesiones nuevos para conservar las pruebas anteriores. Se registran y aprueban las nuevas propuestas por período. Un profesor con disponibilidad vacía no genera una propuesta vacía, respetando el contrato existente. Las aulas continúan siendo informativas.

Se añadió Semilla del sorteo y el botón Nuevo sorteo. El botón prepara nuevas franjas y actualiza el JSON del ejemplo. Después hay que pulsar Cargar escenario y Generar horario. Introducir una semilla permite repetir los datos. El horario ya generado se conserva hasta cargar el siguiente escenario.

## Archivos

- `frontend/js/escenario-masivo.js`: `crearAleatorio` y comprobación de compatibilidad del catálogo.
- `frontend/js/organizador.js`: nueva opción, reutilización del catálogo, controles de semilla y tratamiento de franjas vacías.
- `frontend/index.html`: selector y controles del sorteo.
- `frontend/data/prueba-119-aleatorio.json`: instantánea del nuevo escenario con semilla `30112026`.
- `frontend/tests/escenario-aleatorio.js`: conservación de catálogo y grupos, franjas válidas, reproducibilidad, variación de semilla y compatibilidad para reutilizar IDs.
- `frontend/README.md` y `docs/ANTES_DE_DESARROLLAR.md`: instrucciones y alcance actualizado.

No se modificó el algoritmo ni sus reglas, y no se crearon ramas ni commits.

## Verificación integrada

La demostración generó el trabajo local 18, horarios 69–72. Las cuatro versiones son factibles y tienen 414 sesiones asignadas, 18 pendientes, cero conflictos y costo blando 16740. Todos los pendientes recibieron diagnóstico H01. El motor utilizó 10044 ms con presupuesto de diez segundos. El resultado no afirma que se haya demostrado el óptimo.

La primera versión usa 175 sesiones en turno contrario. Su reparto es:

| Grupo del profesor | Clases en mañana | Clases en noche | Total |
| --- | ---: | ---: | ---: |
| M | 191 | 104 | 295 |
| N | 71 | 48 | 119 |
| Total | 262 | 152 | 414 |

Se verificó que los 119 IDs coinciden con los del último escenario anterior, trabajo 17, y que el número global de profesores permaneció en 289 antes y después de cargar la variante. Los demás profesores de esa cifra pertenecen a pruebas anteriores. Las pruebas JavaScript de la nueva variante y de los escenarios previos pasaron. El botón Nuevo sorteo se probó en la interfaz y se restauró la semilla inicial para dejar visible la ejecución documentada.

Los IDs y tiempos corresponden a esta base local y pueden variar en otra ejecución.
