# Reglas actuales y funcionamiento del algoritmo organizador

Fecha de consolidación: **2 de diciembre de 2026, hora de Lima**.

Este documento reúne las decisiones del usuario hasta esta fecha y las contrasta con el código del proyecto. Explica la generación automática, las reglas H y S, la edición del coordinador y las simulaciones. Los datos de una prueba y sus resultados se distinguen de las reglas generales.

El alcance actual es **probar y completar el algoritmo organizador** mediante la demo HTML, el núcleo Haskell, el motor Prolog y SQLite. Las pantallas administrativas completas y la autenticación definitiva se retoman después. La demo permite cambiar de usuario con un botón.

## 1. Cómo leer las decisiones vigentes

`DISENO_v3.md` conserva el alcance general original. Las decisiones posteriores del usuario sustituyen los puntos que hayan cambiado. Deben leerse junto con [ANTES_DE_DESARROLLAR.md](ANTES_DE_DESARROLLAR.md), el [catálogo de reglas](../contracts/reglas.md), el [contrato del motor](solicitudes/2026-11-23_0040_M2_a_M1_contrato-del-motor.md) y los [reportes de cambios](cambios/).

El diseño original está en `C:\Users\Windows 10\Desktop\Uni\Ciclo 7\Lengua\DISENO_v3.md`. Este documento no lo modifica.

Los códigos **H11 y H12 tienen las definiciones actuales de grupos docentes y permisos de aulas especiales**. Las menciones del diseño original a códigos reservados o descartados no describen estas ampliaciones. S03 a S06 continúan sin uso.

Hay dos configuraciones relevantes para interpretar pruebas anteriores:

| Configuración del período | Comportamiento |
| --- | --- |
| Modo docente sin `politicaAulas` | Disponibilidad, habilitación, jornada y grupos docentes cuando están configurados. Las aulas son informativas y no se controla su ocupación. |
| Modo docente con `politicaAulas` | Lo anterior, más exclusividad de todas las aulas del período y permisos para las especiales. Es la configuración de la simulación actual de 294 cursos. |

Haskell solicita el modo actual al motor con `soloDisponibilidadDocente = true`. La compatibilidad de Prolog con entradas históricas que omiten ese campo no reactiva sus restricciones antiguas en la demo actual.

## 2. Qué organiza y qué significan sus datos

El motor recibe las sesiones abiertas del período. Para cada sesión intenta elegir **profesor, aula, día y hora de inicio**. El fin se obtiene sumando la duración de la sesión. Si no consigue ubicarla, la conserva como pendiente.

- Un **curso** es la materia. Una **sección** pertenece a un curso y período y contiene sus sesiones.
- Una **sesión** es una unidad que se ubica completa. Por defecto dura 60 minutos; el coordinador define su duración.
- Una **asignación** es la ubicación de esa sesión. También registra `fijada` y su origen manual o automático.
- La **grilla** indica los posibles inicios. En las simulaciones actuales avanza cada 30 minutos; esto no convierte una clase de una hora en una de media hora.
- **M/N, LMV/MJS y P/S son grupos de profesores**. No son los grupos o cohortes de alumnos.

Se usan minutos desde medianoche: 480 es 08:00, 1080 es 18:00 y 1350 es 22:30. Los días son 1 = lunes hasta 7 = domingo. Las simulaciones actuales activan lunes a sábado.

Los intervalos son `[inicio, fin)`: incluyen el inicio y excluyen el fin. Por tanto, una clase de 08:00 a 09:00 puede ser seguida inmediatamente por otra de 09:00 a 10:00 con el mismo profesor o aula.

Una sesión de dos horas ocupa las dos horas completas y reserva todos sus bloques de grilla. El motor no la acorta, no la fragmenta ni modifica las horas del curso para hacerla caber. El ejemplo que transformó 60 sesiones en 111 sesiones de una hora hizo esa conversión **al preparar los datos**, conservando las 111 horas originales. La misma conservación de carga debe mantenerse si luego se cambia la división de sesiones.

## 3. Reglas duras H

Una regla dura activa impide aceptar una asignación automática incompatible. Una sesión pendiente no es, por sí misma, una violación dura: es trabajo que queda sin resolver. Los borradores manuales pueden conservar conflictos para que el coordinador los corrija; publicar exige un horario completo y válido.

| Código | Estado actual | Regla y efecto |
| --- | --- | --- |
| **H01** | Activa | Un profesor no puede dictar dos sesiones solapadas el mismo día. Se reserva toda la duración, aunque sean cursos o aulas diferentes. |
| **H02** | Condicional | Con `politicaAulas`, una misma aula no puede alojar dos sesiones solapadas. Afecta tanto a aulas normales como a laboratorios y salas de cómputo. Sin esa política, los ejemplos docentes anteriores permiten coincidencias de aula. |
| **H03** | Activa en generación y borradores | La sesión debe caber completa en la disponibilidad efectiva aprobada para ese profesor, curso y día. La disponibilidad general vigente, cuando existe, acota las franjas aprobadas. La excepción de una clase ya publicada se explica en la sección 10. |
| **H04** | Suspendida | No se compara el número de alumnos con la capacidad del aula para organizar. Ambos datos siguen en el catálogo. |
| **H05** | Suspendida | No se impiden cruces por grupo de alumnos. Esto no suspende los grupos docentes H11. |
| **H06** | Activa | El profesor debe estar habilitado por el coordinador para dictar el curso. Una propuesta sin aprobar no lo habilita ni participa en el motor. |
| **H07** | Suspendida | No se verifica de forma general el tipo de aula ni su equipamiento. La autorización de cursos y profesores para aulas especiales se comprueba expresamente mediante H12. |
| **H08** | Activa | La sesión debe estar en un día activo, comenzar en la grilla, tener duración positiva múltiplo del paso y caber completa en la jornada. No puede atravesar recesos expresamente configurados. |
| **H09** | Suspendida | No se obliga a separar en días distintos las sesiones de una misma sección. Pueden ir el mismo día si cumplen las restricciones activas. |
| **H10** | Retirada | No hay máximos de carga diaria o semanal ni descanso mínimo entre clases por esta regla. La disponibilidad delimita el tiempo ofrecido por el profesor. Tampoco se aplican estos límites a la edición del coordinador. |
| **H11** | Condicional a `organizacionDocente` | Respeta los días LMV/MJS, las ventanas M/N y el subgrupo P/S, incluidos sus almuerzos. Un profesor sin perfil de grupo en un período que tiene esta organización no es candidato. El turno contrario tiene el tratamiento de respaldo descrito más adelante. |
| **H12** | Condicional a `politicaAulas` | Solo se usan las aulas disponibles del período. Un curso especial requiere un aula especial con permiso explícito para la pareja curso-profesor. Los cursos ordinarios no entran en aulas especiales y los especiales no pasan a aulas normales. |

### Disponibilidad aprobada y elección de profesor

El coordinador crea las categorías y los cursos y asigna cada profesor a una categoría. Un profesor puede proponer horarios para cursos de su categoría, incluso si todavía no está asignado a ellos. La propuesta no se considera en el organizador hasta ser aprobada.

La aprobación habilita al profesor para dictar el curso y aprueba las franjas propuestas. **No obliga al algoritmo a elegirlo** si hay otros profesores aprobados para ese curso. La aprobación tampoco reserva automáticamente una clase: la asignación resulta de la generación o de la edición del coordinador.

La disponibilidad efectiva se calcula así:

1. Se reúnen las franjas aprobadas para el profesor, curso y período.
2. Se fusionan las franjas contiguas o solapadas del mismo día.
3. Si el profesor registró disponibilidad general para ese período, se toma la intersección con ella.
4. Si no hay un registro general, se usan las franjas aprobadas. Un registro general explícitamente vacío sí deja al profesor sin disponibilidad efectiva.

Una sesión debe caber de principio a fin en una franja efectiva. Tener dos intervalos separados no permite que una clase atraviese el tiempo no disponible entre ellos.

### Aulas normales y especiales

La aclaración más reciente del usuario exige que **un aula ocupada no se asigne a otro profesor a la vez**. Sí puede haber clases simultáneas en aulas distintas, con profesores distintos y cumpliendo sus permisos.

`politicaAulas` contiene:

| Campo | Significado |
| --- | --- |
| `aulasDisponibles` | IDs de las aulas que puede usar ese período. Evita sumar aulas de pruebas históricas como recursos adicionales. |
| `cursosEspeciales` | IDs de los cursos que deben usar aulas especiales. |
| `aulasEspeciales` | Aulas especiales y sus permisos explícitos `{cursoId, profesorId}`. |

Estar habilitado para un curso y estar autorizado para dictarlo en un laboratorio son requisitos separados. También debe existir disponibilidad aprobada. Si un curso especial no encuentra una combinación permitida, queda pendiente; no se lo mueve a un aula normal para ocultar el problema.

El permiso actual se define por **curso, profesor y aula**. La etiqueta «laboratorio» o «cómputo» permite presentar la categoría, pero el control efectivo usa los IDs y los permisos. No se comprueban cantidades de computadoras, equipos específicos ni capacidad. En la simulación actual, todas las sesiones de cada curso designado especial siguen esa política; no se ha añadido una excepción por sesión de teoría.

## 4. Grupos docentes, días, turnos y almuerzo

Cada profesor tiene tres atributos independientes: turno preferente M/N, grupo de días LMV/MJS y subgrupo horario P/S.

| Atributo | Valores |
| --- | --- |
| Turno | M = mañana; N = noche. |
| Días | LMV = lunes, miércoles y viernes; MJS = martes, jueves y sábado. |
| Subgrupo | P o S, con inicios desplazados media hora. |

Las ventanas predeterminadas aprobadas son:

| Turno | Subgrupo | Inicio | Fin | Almuerzo bloqueado |
| --- | --- | --- | --- | --- |
| M | P | 08:00 | 18:00 | 12:00–12:30 |
| M | S | 08:30 | 18:30 | 12:30–13:00 |
| N | P | 18:00 | 22:00 | Sin pausa adicional |
| N | S | 18:30 | 22:30 | Sin pausa adicional |

La media hora de almuerzo escalonada busca repartir la asistencia a la cafetería. Una clase no puede atravesarla. Después del almuerzo, el profesor puede volver a dictar dentro de su ventana y disponibilidad. Las ventanas son límites permitidos: **no obligan a comenzar a esa hora ni a llenar todas las horas del profesor**.

No hay recesos globales implícitos. La configuración parte de `recesos: []`. Los almuerzos de esta tabla son bloqueos expresamente solicitados por el usuario. Otros recesos solo se aplicarán cuando el coordinador los configure.

### Reparto de profesores en los datos de prueba

El reparto general inicial de la demo divide M/N por mitades, con el sobrante en M. Dentro de cada turno divide LMV/MJS por mitades, con el sobrante en LMV, y alterna P/S empezando por P.

Para los escenarios de **119 profesores**, el usuario pidió una proporción específica del 70% en M. Redondear 119 × 0,70 produce 83 M y deja 36 N. El reparto resultante es:

| Turno | LMV | MJS | Total |
| --- | ---: | ---: | ---: |
| M | 42 | 41 | 83 |
| N | 18 | 18 | 36 |
| Total | 60 | 59 | 119 |

Estos números son datos de simulación. El motor **no impone universalmente una cuota del 70% ni redistribuye profesores entre LMV y MJS para mejorar el resultado**. Recibe los perfiles ya definidos y los respeta. Más adelante, profesor o coordinador indicarán esos grupos mediante su interfaz. Actualmente se guardan por período y pueden prepararse mediante la configuración JSON.

## 5. Reglas blandas S y costo mostrado

Las reglas blandas comparan horarios válidos. Sus puntos no son dinero ni el número de conflictos. Tener costo cero no implica que todas las sesiones hayan quedado asignadas.

| Código | Estado | Cálculo actual |
| --- | --- | --- |
| **S01** | Activa | Penaliza minutos de hueco entre clases consecutivas del mismo profesor y día, descontando la tolerancia configurada. |
| **S02** | Desactivada, costo 0 | No se penalizan desplazamientos entre pisos o edificios. Activar ocupación de aulas o permisos especiales no reactiva esta regla. |
| **S03–S06** | Sin uso | No forman parte del puntaje actual. No se asignan significados nuevos a estos códigos. |
| **S07** | Activa según modo | Penaliza cambios respecto de las asignaciones automáticas movibles del horario base cuando se regenera conservando cambios. |

### S01: huecos entre clases

Para cada profesor y día se ordenan las clases por hora de inicio y se consideran solo pares consecutivos:

```text
huecoMin = inicioDeLaSiguiente − finDeLaAnterior
costoDelPar = pesoHueco × max(0, huecoMin − toleranciaHuecoMin)
S01 = suma de los costos de esos pares
```

Ejemplo: clases de 08:00–09:00 y 10:00–11:00 dejan 60 minutos de hueco. Con tolerancia 0, peso 1 da 60 puntos y peso 5 da 300. Con peso 0 no se penaliza ese tiempo. No se cuenta el tiempo anterior a la primera clase ni posterior a la última, ni se comparan clases de días distintos.

**El cálculo actual incluye el almuerzo u otro receso dentro del hueco** si hay clases a ambos lados. Por ejemplo, terminar a las 12:00 y volver a las 12:30 suma 30 minutos antes de descontar la tolerancia. H11 bloquea esa pausa, pero S01 todavía no la resta. Este comportamiento ya figura en el reporte de grupos; no se introduce aquí una regla nueva para excluirlo.

### S02: desplazamiento espacial

En el diseño original se valoraban pares consecutivos cercanos en el tiempo y la diferencia de piso o edificio. Esa penalización está suspendida en el modo actual. `pesoPiso`, `pesoEdificio` y `consecutivoMaxMin` conservan compatibilidad de datos, pero no agregan costo espacial a estas simulaciones.

### S07: estabilidad al regenerar

Se compara la ubicación nueva de cada sesión automática movible con su ubicación base. Cambiar profesor, aula, día u hora genera **una sola penalización `pesoEstabilidad` por sesión**, aunque cambien varios campos. El costo se atribuye al profesor que recibe la sesión en el nuevo horario.

Las asignaciones manuales o fijadas que se conservan son obligatorias y no generan este costo. Si una sesión antes asignada queda pendiente, **no se le aplica S07**; la pérdida de cobertura ya se considera en la primera prioridad del algoritmo. S07 también vale cero al generar desde cero, al descartar cambios y al completar.

El costo blando mostrado es:

```text
costoBlando = S01 + S02 + S07
```

La interfaz conserva los conteos de asignadas, pendientes y conflictos por separado. El desglose permite consultar los costos por regla y el núcleo también los calcula por profesor.

## 6. Qué significa buscar el mejor horario

El orden de prioridades vigente es:

1. **Ubicar la mayor cantidad de sesiones**, reduciendo las pendientes.
2. **Usar la menor cantidad de sesiones en turno contrario**, cuando hay organización docente.
3. **Reducir el costo blando**, sumando S01, S02 y S07.

Una mejora de la prioridad anterior pesa más que cualquier mejora de las siguientes. Por ejemplo, ubicar 101 sesiones se prefiere a ubicar 100 con menos huecos, si ambas soluciones son válidas. Con igual cobertura, se prefiere menos uso del turno contrario; con iguales valores anteriores, se compara el costo blando.

El conteo de turno contrario es un criterio interno separado. **No se añade al costo blando que muestra la pantalla**. Tampoco hay una penalización para obligar a que todos los profesores reciban al menos una clase, ni una regla para igualar su carga. La prioridad es cubrir los cursos con las disponibilidades y autorizaciones existentes.

Internamente el motor construye pesos suficientemente grandes para representar ese orden:

```text
objetivoInterno = M × pendientes + B × sesionesEnTurnoContrario + costoBlando
```

`M` domina los criterios inferiores y `B` domina el costo blando. Sin organización docente no se usa el término de turno contrario. Estos pesos internos se calculan con cotas del problema y no son el campo «Peso de huecos» de la interfaz.

### Turno contrario como respaldo

Con `permitirTurnoContrario = true`, valor predeterminado de la demo:

1. El primer intento usa solo el turno propio y recibe la mitad del presupuesto de búsqueda.
2. Si ubica todas las sesiones, se conserva su resultado.
3. Si quedan pendientes, se intenta otra búsqueda con el tiempo restante permitiendo ambos turnos.
4. La segunda fase sustituye a la primera **solo si coloca más sesiones**. No basta con mejorar el costo.

La segunda fase puede reorganizar asignaciones automáticas del primer intento; no se limita a añadir clases en celdas vacías. Conserva las ubicaciones obligatorias y respeta disponibilidad, permisos, días LMV/MJS, subgrupo P/S y sus pausas. Un profesor M solo puede ir a N si también tiene disponibilidad aprobada allí; lo mismo vale para N hacia M. No se cambia su grupo de días ni su subgrupo.

Las ediciones o fijaciones obligatorias retenidas pueden mantener un turno contrario ya elegido por el coordinador, si son compatibles con la configuración y disponibilidad. Una incompatibilidad se devuelve al coordinador, sin mover silenciosamente la asignación retenida.

La comparación entre fases usa **lo encontrado dentro del tiempo disponible**. Si el intento propio quedó incompleto por tiempo, pasar a la fase ampliada no demuestra que fuera imposible cubrir más sesiones solo en el turno propio.

## 7. Cómo trabaja el algoritmo, paso a paso

### Paso 1: preparar el contexto en Haskell

Se leen el período, su configuración, las sesiones abiertas, los profesores habilitados, las franjas aprobadas, los grupos y las aulas. Se calcula la disponibilidad efectiva y se aplica el modo solicitado: desde cero, conservar, descartar o completar.

Se revisan IDs, referencias, duraciones, intervalos, pesos y configuración. Los errores estructurales se distinguen de las violaciones H. Por ejemplo, referenciar un profesor inexistente es un error de datos; solapar dos clases de un profesor es H01. Aunque la capacidad y los matriculados no restrinjan el ordenamiento, siguen siendo campos de datos válidos y no admiten valores negativos.

Las asignaciones que deban conservarse se validan antes de ejecutar Prolog. Si chocan entre sí, quedan fuera de la disponibilidad o incumplen otra regla activa, la operación devuelve el conflicto para decisión del coordinador.

### Paso 2: construir candidatos en Prolog

Para cada sesión se generan combinaciones posibles de profesor, día, inicio y aula. Se filtran por habilitación, disponibilidad, jornada, duración, recesos, grupos, permisos especiales y restricciones que deban respetarse.

Las ubicaciones completas retenidas se convierten en restricciones obligatorias. Las restricciones parciales limitan solo los campos informados; si la sesión no puede ubicarse respetándolas, puede quedar pendiente. Una sesión no obligatoria sin candidatos se registra directamente como pendiente.

### Paso 3: ordenar las sesiones para explorar

El motor prioriza las asignaciones obligatorias y después las sesiones con menos combinaciones candidatas, usando el ID para desempatar. Esto permite afrontar pronto las decisiones más restringidas. Es una estrategia de exploración; no elimina las prioridades de cobertura y costo del resultado final.

### Paso 4: explorar combinaciones y reservar recursos

La implementación usa **búsqueda con retroceso**, dominios finitos de `clpfd` y poda por cotas. Prueba una ubicación, reserva todos sus bloques de tiempo y continúa con la siguiente sesión. Si la combinación no permite seguir, retrocede y prueba otra.

Siempre reserva la ocupación del profesor. Cuando `politicaAulas` está activa también reserva el aula. No reserva ocupación de grupos de alumnos ni aplica separación de sección por día, porque H05 y H09 están suspendidas.

Si una sesión es movible y tiene ubicación previa, intenta primero conservarla cuando sea compatible. También contempla dejar pendiente una sesión no obligatoria para no bloquear combinaciones que permitan colocar más clases en total. Esto evita depender exclusivamente de una primera elección local.

Cuando ya conoce soluciones, descarta ramas que no pueden mejorar los criterios que está comparando. Mantiene hasta el número solicitado de alternativas. No es un modelo de aprendizaje automático: no entrena con horarios anteriores ni aprende nuevas reglas de las pruebas.

### Paso 5: evaluar y conservar alternativas

Cada solución contabiliza las asignadas, las pendientes, las sesiones en turno contrario y el costo blando. Al mejorar la cobertura se descartan alternativas con peor cobertura; con igual cobertura se prioriza menor uso del contrario. Dentro de esos valores se ordena por costo blando.

Se solicitan **de una a cuatro versiones en total**, no cuatro alternativas más una principal. Son distintas por sus asignaciones. Pueden tener distinto costo blando, pero las devueltas por esta implementación mantienen igual cantidad de asignadas y de sesiones en turno contrario. Si se encuentran menos versiones que las pedidas, se devuelven las disponibles.

Sin política de aulas, el modo docente usa una referencia de aula compatible para evitar multiplicar alternativas que solo cambian un aula informativa. Con la política activa, la elección del aula sí participa como recurso real.

### Paso 6: terminar por búsqueda completa o límite de tiempo

El motor termina cuando completa la exploración que necesita, alcanza una cota suficiente para las alternativas solicitadas o vence el presupuesto. Conserva las mejores soluciones encontradas durante la búsqueda.

| Estado | Interpretación |
| --- | --- |
| `optimo` | El motor completó la búsqueda pertinente o alcanzó una cota que demuestra el objetivo bajo el modelo y los criterios aplicados. Las alternativas pueden tener costos diferentes; no se debe interpretar que todas empatan con el mínimo de la versión 1. |
| `factible` | Encontró soluciones válidas, pero el tiempo o la comparación entre fases no permiten afirmar el óptimo. |
| `timeout` | Se agotó el tiempo antes de disponer de una solución válida para devolver. |
| Error o conflicto | Entrada inválida, asignaciones obligatorias incompatibles, fallo del proceso o salida rechazada por Haskell. Se distingue de un resultado parcial válido. |

En un lote factible puede existir una versión con óptimo demostrado por su propia cota. La demo muestra el estado que recibe para cada versión. Las afirmaciones de optimalidad se limitan al modelo y las prioridades vigentes; no incluyen restricciones suspendidas ni prueban que cada pendiente de una ejecución con tiempo limitado sea inevitable.

### Paso 7: validar de nuevo y guardar en Haskell

Haskell vuelve a comprobar las soluciones con su validador, independiente de la búsqueda Prolog. Exige:

- Cada sesión aparece exactamente una vez, asignada o pendiente.
- No hay referencias inválidas, asignaciones duplicadas ni violaciones duras activas.
- Se conservaron todas las asignaciones obligatorias y se respetaron las restricciones parciales de las sesiones ubicadas.
- El costo blando coincide con el calculado por Haskell.
- El número de alternativas es válido, no se repiten y llegan ordenadas por costo con igual cobertura.

Si la salida es incompatible se rechaza. Las alternativas aceptadas se guardan en SQLite como **nuevos borradores**, con su configuración y vínculo a la base cuando corresponde. Generar o regenerar no sobrescribe el horario base. El cierre explícito de una sesión tiene su propio efecto de retirada, descrito en la sección 10.

## 8. Generar, regenerar, completar y editar

| Operación | Qué se conserva | Qué puede reorganizarse |
| --- | --- | --- |
| Desde cero | No toma ubicaciones de una base. Las nuevas asignaciones son automáticas y `fijada = false`. | Todas las sesiones abiertas. S07 vale cero. |
| Regenerar conservando cambios | Conserva ubicación completa y valor original de `fijada` de las asignaciones manuales o fijadas. | Las automáticas no fijadas. Sus ubicaciones base sirven para S07. |
| Regenerar descartando cambios | No conserva ubicaciones ni fijaciones de la base. La base permanece guardada. | Todas las sesiones abiertas. Todas las asignaciones del nuevo borrador tienen `fijada = false`; S07 vale cero. |
| Completar pendientes | Conserva todas las asignaciones existentes, con su ubicación, origen y valor original de `fijada`. | Solo las pendientes. Las conservadas son obligatorias para esa ejecución, aunque su marca `fijada` original fuera false. S07 vale cero. |
| Borrar una asignación | Conserva la sesión abierta, sin ubicación. | Vuelve a estar pendiente y el motor puede ubicarla en otra ejecución. |
| Cerrar una sesión | La sesión deja de participar como abierta. | Se retiran sus asignaciones; no queda como pendiente que el motor deba recuperar. |

Una creación o movimiento hecho por el coordinador marca el origen como **manual**. Una asignación generada por el motor tiene origen **automático**. `fijada` es un bloqueo explícito separado del origen: poner `fijada = false` a una asignación manual no elimina por sí solo su conservación en el modo «conservar cambios».

Cada nuevo borrador conserva las marcas originales de las asignaciones retenidas; no se transforma todo lo conservado en `fijada = true`. Las ubicaciones retenidas son obligatorias para el motor por el modo elegido. Si una de ellas es incompatible, se devuelve el conflicto para que el coordinador tome la decisión.

El coordinador puede crear, mover, borrar y fijar asignaciones en un borrador. Puede simular una edición antes de guardarla y conservar un borrador con violaciones para corregirlas. El sistema no le impone los límites de carga retirados de H10. Para publicar, siguen siendo necesarios **cero conflictos duros y cero sesiones pendientes**. La edición ordinaria de un horario ya publicado no se habilita como si fuera un borrador.

## 9. Qué ocurre con las pendientes

El objetivo es colocar la mayor cantidad posible de sesiones y dejar el menor trabajo al coordinador. Lo que no se ubica se devuelve identificado, sin eliminar la sesión ni inventar una disponibilidad.

El diagnóstico incluye sesión, curso, profesores considerados y motivo. Puede indicar H06 por falta de habilitación, H03 por disponibilidad insuficiente, H08 por jornada, H11 por grupos o H12 por falta de aula permitida. Cuando los candidatos chocan con lo ya asignado puede indicar H01, H02 o competencia entre varios recursos.

El diagnóstico se refiere al contexto y al horario obtenido. Si dice que todos los candidatos chocan con las clases asignadas, **no significa necesariamente que ninguna reorganización global pueda resolverlo**. También puede indicar que había candidatos compatibles pero la sesión quedó pendiente en el resultado encontrado. Con estado factible, una búsqueda más larga o una combinación diferente puede mejorar la cobertura.

En las simulaciones todas las sesiones nuevas duran una hora. La prioridad actual cuenta sesiones, no horas acumuladas: con duraciones diferentes, maximizar el número de sesiones no equivale a maximizar minutos impartidos. La conservación de la carga del curso sigue siendo una condición de preparación de datos; el motor no reescribe esa carga.

## 10. Disponibilidad posterior, publicación, avisos y sesiones

Son acuerdos de funcionamiento del producto que acompañan al algoritmo:

| Situación | Decisión vigente y estado actual |
| --- | --- |
| Cambia la disponibilidad del profesor | Se guarda en la base. Las nuevas generaciones usan la disponibilidad efectiva actual. |
| La nueva disponibilidad afecta una clase ya publicada | La clase **permanece en su horario**. Se genera alerta por falta de disponibilidad y debe avisarse tanto al profesor como al coordinador. No se reordena ni elimina automáticamente. H03 se trata como aviso en ese publicado, no como motivo para desplazarlo. |
| Avisos a ambas partes | El backend registra los avisos y expone `/avisos` con acceso por rol. El centro completo de notificaciones y su presentación final para ambos usuarios no están desarrollados en el banco de pruebas HTML. No se afirma que existan correo o notificaciones push. |
| Cierre de una sesión | Está implementado el cierre y se retira la asignación de los horarios, incluidos los publicados. La sesión cerrada deja de ser una pendiente del organizador. |
| Apertura de una sesión | El acuerdo es que una sesión abierta o nueva aparezca para recibir horario. Se pueden crear nuevas sesiones; la API revisada no tiene una operación específica para reabrir una sesión cerrada. Ese flujo administrativo queda pendiente. |
| Límites de carga nuevos | No se aplica H10 ni se altera automáticamente una clase existente por máximos diarios, semanales o descansos mínimos retirados. |

La aprobación, categorías, disponibilidad y sesiones tienen soporte en el backend, pero las pantallas completas de administración no son el foco actual. El CRUD administrativo de profesores, aulas, categorías, cursos, secciones y sesiones corresponde a M3; M2 concentra la lógica de horarios, validación, docentes y adaptador Haskell del motor. El desarrollo del motor Prolog corresponde a M1. Este documento no añade tareas de implementación a esos módulos.

## 11. Controles de la demo y reglas visuales

| Control | Efecto |
| --- | --- |
| Semilla del sorteo | Reproduce la disponibilidad sintética del escenario aleatorio. La misma semilla y generador producen los mismos datos. No es una semilla de decisiones del motor ni garantiza la misma salida de una búsqueda limitada por tiempo. |
| Nuevo sorteo | Prepara otra semilla y otras franjas. Después se carga el escenario y se genera. Cambiar únicamente el metadato de semilla en un JSON ya calculado no recalcula sus franjas. |
| Tiempo máximo | Presupuesto en segundos para la búsqueda y sus alternativas. Cuando se usan las dos fases se comparte entre ellas. La interfaz admite 1–300 segundos; el servidor aplica además su máximo configurable, 300 por defecto. Lectura, comunicación, guardado y actualización visual pueden añadir tiempo. |
| Peso de huecos | Multiplicador de S01. No cambia las reglas duras ni sustituye la prioridad de cobertura o turno propio. |
| Versiones | Solicita de 1 a 4 horarios distintos dentro de la búsqueda. No garantiza que existan o se encuentren todas las versiones pedidas. |
| Modo de generación | Define qué se conserva del horario base según la sección 8. |
| Botón con cantidad y signo + | Cuando coinciden sesiones en una celda, abre un modal con sus opciones. Elegir una cambia la tarjeta visible y sus continuaciones; no elimina las demás clases ni modifica sus asignaciones. |
| Arrastrar una clase | En un borrador del coordinador permite intentar mover la sesión completa a una celda vacía. Se simula y se revisan conflictos antes de guardar. |
| Solo aulas especiales | Filtra el calendario y el modal para mostrar laboratorios y salas de cómputo. «Mostrar todas las aulas» restaura la vista. Los indicadores conservan los totales del horario completo. |

Los filtros y la selección visual no cambian el objetivo, las reservas ni las reglas. El arrastre sigue comprobando ocupación con todas las asignaciones, incluidas las ocultas por el filtro. La elección manual del coordinador sí modifica la ubicación y marca el origen manual cuando se guarda.

## 12. Escenarios solicitados y situación de la simulación actual

Los escenarios se conservan como pruebas independientes. Tener varias clases simultáneas en distintas aulas es válido; los casos preparados de conflicto son demandas que compiten por recursos, no autorización para guardar automáticamente profesores o aulas solapados.

| Escenario | Datos y propósito |
| --- | --- |
| Pruebas iniciales | Al menos 50 sesiones, coincidencias horarias en aulas distintas, sesiones de dos horas y sesiones difíciles o imposibles. El ejemplo de 60 sesiones sumaba 111 horas. |
| Grupos docentes | Conversión del ejemplo a 111 sesiones de una hora, manteniendo 111 horas. Comprueba M/N, LMV/MJS, P/S, almuerzos y respaldo del turno contrario. |
| 119 profesores y diez conflictos | 83 M, 36 N, 60 LMV, 59 MJS; 147 cursos y 432 sesiones. Diez profesores tienen tres horas exclusivas por cubrir y solo dos disponibles: se fuerza al menos una pendiente en cada caso. |
| 119 profesores totalmente aleatorio | Mismos profesores, grupos, cursos y 432 sesiones. Sortea otra vez la disponibilidad, sin imponer aquellos diez déficits. Puede producir días sin disponibilidad o con solo dos horas. |
| 294 cursos y aulas especiales | Duplica los 147 cursos y sus sesiones hasta 864, con los mismos 119 profesores. Reutiliza la disponibilidad de la base aleatoria y activa ocupación y permisos de aulas. |

La simulación actual de aulas especiales tiene **6 aulas normales, 2 laboratorios y 2 salas de cómputo**. Designa 29 de los 294 cursos, el entero más cercano al 10%, para aulas especiales: 15 de laboratorio y 14 de cómputo, con 83 sesiones especiales en total. Cada curso especial de esta prueba tiene un profesor designado y dos aulas permitidas de su categoría. El modelo de permisos admite otras listas explícitas en futuras configuraciones.

La ejecución documentada en el [reporte del 2 de diciembre](cambios/2026-12-02_M2_simulacion-294-cursos-aulas-especiales.md), con diez segundos de búsqueda, produjo cuatro versiones **factibles** con 461 asignadas, 403 pendientes, cero conflictos y costo blando 20220. Ubicó 81 de las 83 sesiones especiales; la primera versión utilizó 202 sesiones en turno contrario. Son resultados de esa ejecución, no valores garantizados ni prueba de que no exista una solución mejor.

Los archivos JSON de pruebas describen entradas sintéticas. Los índices de base cero usados en `reglasAulas` del escenario se convierten a IDs reales al cargar; no deben enviarse como si fueran IDs de la API.

## 13. Límites actuales que deben conocer los desarrolladores

- No se promete el óptimo cuando la búsqueda termina como factible. Un mayor tiempo permite explorar más; no garantiza una mejora.
- La prioridad cuenta sesiones. Si se introducen duraciones diferentes, no se ha cambiado el objetivo para maximizar horas.
- S01 incluye las pausas dentro del hueco entre clases; no hay una exclusión especial del almuerzo en el costo.
- No se garantiza una clase para cada profesor, equilibrio de carga ni reparto equitativo de pendientes.
- No se modelan capacidad, cantidad de alumnos, conflictos de cohortes, separación de sección por días, equipos individuales ni costo de traslado. Los permisos de aulas especiales sí se aplican cuando están configurados.
- Los porcentajes de profesores y cursos especiales pertenecen a los datos de prueba. La configuración decide los grupos y permisos; el motor no los inventa.
- El menú de grupos, permisos especiales y duración, el centro final de notificaciones y la reapertura específica de sesiones no están completos en la demo. Los acuerdos de producto siguen vigentes para su desarrollo posterior.

Estos puntos describen el estado revisado. Este documento no cambia reglas ni modifica el código del organizador.

## 14. Archivos de referencia para verificar o continuar

Las rutas siguientes son relativas a la raíz de `horario-org`, actualmente en `C:\Users\Windows 10\.codex\.chatgpt-projects\g-p-6a1e5422089c819180d527b7c65264d8\horario-org`.

| Archivo | Qué consultar |
| --- | --- |
| [contracts/reglas.md](../contracts/reglas.md) | Catálogo resumido vigente de reglas. |
| [prolog_engine/motor.pl](../prolog_engine/motor.pl) | Candidatos, búsqueda, reservas, fases, prioridades y alternativas. |
| [backend/src/Domain/Validador.hs](../backend/src/Domain/Validador.hs) | Validación Haskell, costos S y diagnóstico de pendientes. |
| [backend/src/Domain/Disponibilidad.hs](../backend/src/Domain/Disponibilidad.hs) | Normalización e intersección de disponibilidad aprobada y general. |
| [backend/src/Domain/GruposDocentes.hs](../backend/src/Domain/GruposDocentes.hs) | Ventanas, grupos, almuerzos y turno contrario. |
| [backend/src/Domain/AulasEspeciales.hs](../backend/src/Domain/AulasEspeciales.hs) | Aulas permitidas y parejas curso-profesor. |
| [backend/src/UseCases/Generacion.hs](../backend/src/UseCases/Generacion.hs) | Modos de generación, conservación y validación de salidas. |
| [backend/src/UseCases/Horarios.hs](../backend/src/UseCases/Horarios.hs) | Edición, origen manual, fijaciones, publicación y alertas. |
| [backend/src/UseCases/Docentes.hs](../backend/src/UseCases/Docentes.hs) | Propuestas, aprobación, disponibilidad y cierre de sesión. |
| [backend/src/Adapters/Prolog/JSON.hs](../backend/src/Adapters/Prolog/JSON.hs) | Construcción del contrato enviado al motor. |
| [contracts/motor.schema.json](../contracts/motor.schema.json) y [contracts/openapi.yaml](../contracts/openapi.yaml) | Formatos del motor y API. |
| [frontend/js/organizador.js](../frontend/js/organizador.js) y [frontend/README.md](../frontend/README.md) | Carga, controles, calendario y uso de la demo. |
| [frontend/js/escenario-masivo.js](../frontend/js/escenario-masivo.js) y [frontend/js/escenario-aulas-especiales.js](../frontend/js/escenario-aulas-especiales.js) | Repartos y construcción reproducible de escenarios. |
| [docs/cambios/](cambios/) | Historial de decisiones, cambios y resultados de pruebas. Las notas antiguas conservan el alcance de su fecha. |
