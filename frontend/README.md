# HorarioUTP — Administración y Portal docente

## Primera versión del organizador real

La entrada principal es `index.html`. Desde la raíz del proyecto ejecuta `.\iniciar-demo.ps1` en PowerShell y abre `http://localhost:8088`. El script compila Haskell, conecta SWI-Prolog y usa SQLite en la carpeta temporal `horario-organizador-demo`. Puedes elegir otro puerto con `-Puerto` y otra base con `-BaseDatos`.

Para reiniciar después de un cambio de Haskell, detén primero el servidor con Ctrl+C en su terminal. Windows bloquea la copia del ejecutable mientras está en uso.

Carga un escenario y pulsa Generar horario. Puedes pedir hasta cuatro versiones, compararlas y consultar los motivos de las sesiones pendientes. Editar datos del escenario permite ajustar la jornada, aulas, docentes, cursos, grupos y duración de las sesiones mediante JSON. Los índices de `profesores[].cursos` empiezan en 0 y apuntan a la lista `cursos`. Las franjas de cada profesor del escenario se aprueban para sus cursos al cargarlo. Los códigos y tipos de aula se identifican por escenario para aislar las pruebas en la misma base.

Cambiar usuario recorre coordinador y profesores sin contraseña. Desde un profesor puedes guardar nuevas franjas de disponibilidad. Al volver al coordinador, genera de nuevo para comprobar su efecto. Seleccionar una clase permite simular un movimiento, guardarlo, fijarla o dejarla pendiente. Los modos Conservar, Descartar y Completar usan el horario base seleccionado.

Si varias sesiones coinciden en una celda, el botón con la cantidad y el signo + abre su lista. Elegir una muestra esa sesión y sus continuaciones en la tabla. Esta selección visual se conserva al recargar y es independiente para cada horario. En la vista del coordinador puedes arrastrar una sesión a una celda vacía. Haskell simula el cambio antes de guardarlo. Si aparecen conflictos, puedes cancelarlo o conservarlo como borrador desde el modal de revisión.

El objetivo actual es probar el algoritmo. El resultado proviene del motor Prolog ejecutado por Haskell y guardado en SQLite. Una respuesta factible indica que el límite de tiempo llegó antes de demostrar el óptimo.

### Simulación de 294 cursos y aulas especiales

En el encabezado del calendario, «Solo aulas especiales» filtra las clases de laboratorios y salas de cómputo, incluida la lista de sesiones de cada hora. «Mostrar todas las aulas» restaura la vista completa. Los indicadores conservan los totales del horario y el filtro no modifica las asignaciones ni la validación de espacios ocupados al arrastrar.

La nueva opción predeterminada duplica los 147 cursos de la base aleatoria, manteniendo los 119 profesores, sus grupos y disponibilidad. Se amplía el catálogo con 147 ofertas nuevas y se duplican las sesiones de 432 a 864, todas de una hora. Se reutilizan los IDs de profesores y cursos existentes. Cada profesor conserva sus cursos y queda aprobado también para sus nuevas ofertas equivalentes. Los períodos anteriores se conservan.

29 cursos, el entero más cercano al 10% de 294, requieren aulas especiales: 15 de laboratorio y 14 de cómputo. La prueba tiene seis aulas normales, dos laboratorios y dos salas de cómputo. Cada curso especial cuenta con un profesor designado, habilitado para el curso, y dos aulas permitidas de su categoría. El panel de permisos es una consulta de los datos de simulación, sin formularios administrativos.

Con `configuracion.politicaAulas` activa, ninguna aula puede tener dos clases al mismo tiempo. Las aulas especiales exigen permiso explícito para la pareja curso-profesor. Un curso especial no puede pasar a un aula normal y un curso ordinario no puede entrar a una especial. Se usan solo las diez aulas del período, sin sumar aulas históricas. H04, H05, H07, H09 y H10 mantienen su estado anterior y S02 sigue en cero.

La prueba real de diez segundos produjo cuatro versiones factibles con 461 asignadas, 403 pendientes y cero conflictos. Ubicó 81 de las 83 sesiones especiales. El diagnóstico de la primera versión contiene 148 pendientes H01, 48 H02 y 207 por competencia de varios recursos. El resultado es factible y no demuestra el óptimo.

La instantánea está en `data/prueba-294-cursos-aulas-especiales.json`. En ella los cursos y profesores se referencian por índices de base cero dentro de `reglasAulas`; el cargador los transforma en los IDs reales de la API. Los permisos y la ocupación se implementan en el motor y también se validan en Haskell.

### Escenario totalmente aleatorio con los mismos profesores

La opción «119 profesores · totalmente aleatorio» conserva los profesores, los 147 cursos, las 432 sesiones de 60 minutos y sus grupos M/N, LMV/MJS y P/S. Vuelve a sortear toda la disponibilidad. No impone los diez casos de conflicto ni garantiza días de dos horas. Los posibles pendientes surgen de las franjas sorteadas y de las reglas vigentes. Los nombres de los cursos que contienen Conflicto se conservan como parte del catálogo anterior, sin forzar ya sus horarios.

La semilla inicial `30112026` produce 41 profesores con algún día de su grupo sin disponibilidad y 30 con algún día de exactamente dos horas. El sorteo decide de cero a dos intervalos por día y turno, con inicios en la grilla y duraciones de media hora a cuatro horas por intervalo, limitadas por la ventana y el almuerzo. Se fusionan las franjas solapadas o contiguas. Las franjas pueden ser de 30 minutos aunque las sesiones sigan durando 60, para probar disponibilidad que no alcanza.

Nuevo sorteo cambia la semilla y prepara otro JSON. Después pulsa Cargar escenario y Generar horario. También puedes introducir una semilla para repetir una prueba. La instantánea inicial está en `data/prueba-119-aleatorio.json`.

La carga reutiliza los IDs de los profesores y cursos del catálogo de 119. Si no están en el estado del navegador, los busca en la base por categoría, nombre y código. Si el catálogo aún no existe, primero carga la opción de 119 profesores con diez conflictos. Cada carga aleatoria crea un período, sesiones y propuestas nuevos, conservando los períodos anteriores. Una disponibilidad completamente vacía no genera una propuesta vacía.

La prueba integrada inicial devolvió cuatro versiones factibles con 414 asignadas, 18 pendientes H01, cero conflictos y costo blando 16740. Usó 175 sesiones en turno contrario. Distribución de la primera versión:

| Grupo del profesor | Clases en mañana | Clases en noche |
| --- | ---: | ---: |
| M | 191 | 104 |
| N | 71 | 48 |
| Total | 262 | 152 |

### Escenario de 119 profesores con diez conflictos

Esta opción contiene 119 profesores, 147 cursos, 432 sesiones de 60 minutos y ocho aulas informativas. Se conservan los 12 nombres de profesores y las 111 horas de los cursos de la prueba anterior, y se añaden profesores y cursos. Las disponibilidades se generan de nuevo para este escenario con la semilla reproducible `1192026`. La instantánea completa está en `data/prueba-119-profesores.json` y el generador en `js/escenario-masivo.js`.

| Turno | LMV | MJS | Total |
| --- | ---: | ---: | ---: |
| M | 42 | 41 | 83 |
| N | 18 | 18 | 36 |
| Total | 60 | 59 | 119 |

83 es el entero más cercano al 70% de 119. El sobrante del reparto por días queda en LMV. Se alternan P/S dentro de cada turno. Las franjas aleatorias respetan los días y almuerzos de cada subgrupo. Todos los profesores tienen algún día con exactamente dos horas disponibles y 46 carecen de disponibilidad en al menos un día de su grupo. Algunos también tienen disponibilidad aprobada en el turno contrario.

Hay diez conflictos intencionales, en siete profesores M y tres N: cada uno es el único habilitado para dos cursos que requieren tres sesiones de una hora y solo dispone de una franja semanal de dos horas. No pueden ubicarse las tres sesiones y al menos una debe quedar pendiente por H01. Se preserva el horario válido del resto. Las propuestas del escenario se aprueban al cargarlo, igual que en los ejemplos anteriores.

La prueba integrada obtuvo cuatro versiones factibles con 422 asignadas, diez pendientes H01, cero conflictos y costo blando cero. El motor empleó 10032 ms en esta ejecución con presupuesto de diez segundos. El menú mantiene disponibles los ejemplos anteriores. La carga muestra su progreso por cursos y profesores.

### Escenario de 111 sesiones y grupos docentes

El selector incluye una carga reproducible de 30 cursos, 12 profesores y 8 aulas informativas. Las 60 sesiones originales sumaban 111 horas. Ahora se dividen en 111 sesiones de 60 minutos conservando esa carga. La grilla usa pasos de 30 minutos, seis días de lunes a sábado y jornada de 08:00 a 22:30. El presupuesto inicial de búsqueda es de 10 segundos.

Los profesores se reparten equilibradamente entre M y N, después LMV y MJS dentro de cada turno, y P/S alternados dentro de cada turno. Los sobrantes van a M, LMV y P. M/P va de 08:00 a 18:00 y almuerza de 12:00 a 12:30. M/S va de 08:30 a 18:30 y almuerza de 12:30 a 13:00. N/P va de 18:00 a 22:00 y N/S de 18:30 a 22:30. El panel Grupos y turnos docentes muestra el reparto.

Primero se intenta el turno propio con la mitad del presupuesto. Si quedan pendientes, se usa el tiempo restante para intentar ambos turnos. La segunda fase solo se acepta si reduce pendientes. Mantiene el grupo de días, el subgrupo P/S, la disponibilidad aprobada y los choques docentes. Las tarjetas y el resumen indican cuándo se usó el turno contrario. Los grupos y horarios se persisten en `configuracion.organizacionDocente`. El JSON del ejemplo permite modificarlos. El menú administrativo específico se implementará después.

Dos cursos introducen seis pendientes inevitables: cuatro sesiones del seminario no caben en franjas de media hora y cuatro sesiones de Diana compiten por una disponibilidad de dos horas. La prueba integrada del 29 de noviembre obtuvo cuatro versiones factibles de 105 asignadas, seis pendientes y cero conflictos en 10 segundos. No utilizó el turno contrario porque no reducía esos pendientes. El costo blando observado fue 210. S01 conserva su fórmula y cuenta los huecos entre clases, incluidos los almuerzos cuando hay clases antes y después.

El ejemplo Turno contrario para completar cursos tiene dos profesores y cinco sesiones. En el turno propio caben dos sesiones. Con respaldo se ubican las cinco, con tres en turno contrario, tanto de M a N como de N a M. Si el navegador conserva datos anteriores, vuelve a seleccionar un ejemplo y pulsa Cargar escenario.

Los alumnos, aulas, equipos, grupos de alumnos y separación de una sección por días siguen siendo informativos. S02 vale cero. Las referencias a aulas se conservan por compatibilidad y no representan una planificación de aulas. Consulta el [reporte del acuerdo](../docs/cambios/2026-11-29_1828_M2_grupos-turnos-y-almuerzo.md).

## Pantallas de referencia

Sitio estático, sin build. Abre `administracion.html` (planificador) o `profesores.html` (portal docente) en el navegador.
Ambos comparten datos mediante `localStorage` (clave `horarioUTP.admin.state.v1`).

## Qué incluye
- **Inicio**: avance del ciclo, 4 indicadores clave, tareas priorizadas en lenguaje simple (cada una con su responsable según el MOF) y el flujo del proceso en 5 etapas.
- **Roles y funciones (MOF)**: organigrama, ficha de cada cargo (depende de, supervisa a, misión, funciones, permisos, indicadores), matriz de permisos y matriz RACI.
- **Roles en la demo**: desde el avatar (arriba a la derecha) se cambia el rol. La interfaz oculta o bloquea lo que ese cargo no puede hacer y, si se intenta, explica quién sí puede.
- **CRUD con modales**: crear y editar facultades, cursos y docentes en ventanas modales; toda eliminación pide confirmación en un modal.

## Estructura (SOLID)
- `js/core` utilidades puras (franjas horarias, formato, DOM).
- `js/data` datos semilla.
- `js/infra` almacenamiento y sincronización entre pestañas (contrato get/set/remove).
- `js/domain` reglas de negocio: StateStore, consultas (lectura), servicios (comandos), `roles.js` (MOF y permisos) y `cycle-insights.js` (indicadores).
- `js/ui` piezas compartidas (toasts, menús, sesión, modales, control de acceso por rol).
- `js/admin`, `js/profesores` vistas y controladores; `main.js` de cada uno es la raíz de composición (inyecta dependencias).
- `css/` tokens → base → componentes → específicos por página. Paleta blanco + verde definida en `css/tokens.css`.

## Pruebas
    node tests/aulas-especiales.js                               # duplicación de carga y permisos
    python frontend/tests/auditar-aulas-demo.py 20               # desde la raíz, audita el trabajo real indicado
    node tests/escenario-aleatorio.js                            # mismos profesores y sorteo libre
    node tests/escenario-masivo.js                               # 119 profesores y conflictos intencionales
    node tests/grupos-docentes.js                                # reparto y conservación de horas
    node tests/run.js                                              # dominio
    PLAYWRIGHT_PATH=<ruta a playwright> node tests/e2e.js          # navegador
