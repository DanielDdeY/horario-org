# Primera versión HTML centrada en el algoritmo

- Fecha y hora de Lima, 29 de noviembre de 2026, 16:49.
- Responsabilidad, integración local de frontend M4/M5 y API Haskell.
- Estado, banco de pruebas implementado y comprobado con el motor real.

El usuario decidió mantener HTML, CSS y JavaScript, sustituir el acceso por contraseña por un botón para cambiar de usuario y priorizar completar el organizador antes de continuar con el resto del producto. Estos acuerdos actualizan la planificación de React y autenticación de los documentos originales de M4 y M5.

## Cambios

| Ruta | Cambio |
| --- | --- |
| `horario2` a `frontend` | Cambio de nombre solicitado por el usuario. |
| `frontend/index.html`, `css/organizador.css`, `js/organizador.js` | Entrada al organizador real, escenarios editables en JSON, alternativas, cuadrícula, pendientes, costo, edición y cambio de usuario. |
| `frontend/js/admin/planner-controller.js` | El botón de generación del planificador de referencia abre la entrada al organizador real. |
| `frontend/README.md` | Instrucciones para arrancar y probar esta primera versión. |
| `backend/src/Adapters/Api/Servidor.hs` | En modo demo la petición selecciona coordinador o profesor sin contraseña. |
| `backend/src/Adapters/Api/Frontend.hs` | Sirve los archivos HTML/CSS/JS y dirige el prefijo /api al servidor existente. |
| `backend/app/Main.hs` | Arranque local del banco de pruebas mediante HORARIO_MODO_DEMO y HORARIO_FRONTEND. |
| `backend/horario-org.cabal` | Registra el módulo de archivos del frontend. |
| `iniciar-demo.ps1` | Compila y ejecuta la versión local con SQLite y SWI-Prolog. |
| `docs/ANTES_DE_DESARROLLAR.md` | Registra la nueva prioridad y el alcance de esta versión. |

## Cómo probar

Ejecutar `.\iniciar-demo.ps1` desde la raíz y abrir `http://localhost:8088`. En esta máquina se reutiliza la caché de Stack de la demostración previa. El script añade GHCup, MSYS2 y SWI-Prolog al PATH del proceso.

1. Cargar un escenario y generar de una a cuatro versiones.
2. Elegir una versión y revisar sesiones asignadas, pendientes, violaciones y costo.
3. Seleccionar una clase para simular un movimiento, guardar una edición o fijarla. Regenerar con Conservar para comprobar la restricción, o con Descartar para reorganizar desde cero.
4. Dejar una clase pendiente y usar Completar.
5. Pulsar Cambiar usuario y modificar las franjas del profesor. Volver al coordinador y generar otra vez.

Los escenarios cargados crean períodos independientes. Los tipos de aula llevan un identificador del escenario para impedir que el motor utilice aulas de pruebas anteriores. Los períodos y resultados se persisten en la base de demostración. Las franjas importadas se aprueban para probar directamente la búsqueda.

## Verificación realizada

- Compilación del servidor y revisión de sintaxis de JavaScript y PowerShell.
- Las 18 pruebas originales de JavaScript pasaron después del cambio de nombre.
- Navegador con API, SQLite y Prolog reales. El escenario completo produjo cuatro alternativas con cinco sesiones ubicadas y cero violaciones. El escenario de capacidad dejó dos sesiones pendientes con H04.
- El botón Cambiar usuario mostró las franjas de Ana y Luis. La simulación informó cero conflictos en una fijación y la regeneración conservó esa ubicación.
- La API local sirve frontend y /api desde el mismo origen.
- Se guardó la disponibilidad vacía de Ana desde su vista y se generó desde cero. El resultado ubicó las cinco sesiones con Luis, con cero pendientes y cero conflictos.
- Las 22 pruebas de la API y SQLite pasaron. Se ejecutó el binario `backend/.stack-work/dist/1a191874/build/pruebas-m3/pruebas-m3.exe` desde backend. Stack lo compiló, pero el paso de copiar el servidor a su carpeta de instalación encontró el ejecutable en uso. Ejecutar la suite compilada permitió verificarla sin interrumpir la página.

## Alcance y pendientes

El banco de pruebas está pensado para explorar el algoritmo con datos ficticios. Los formularios completos de administración, autenticación y otras entregas de M4/M5 se retomarán después de completar el organizador. El script usa SQLite en la carpeta temporal `horario-organizador-demo` y escucha en 127.0.0.1.

Los acuerdos previos sobre stderr y tiempoMs en errores del motor siguen pendientes de implementación en el adaptador y su esquema. El funcionamiento observado permite probar el organizador. Su rendimiento y optimalidad en cargas reales requieren la etapa de evaluación del motor.

## Contexto consultado

Diseño v3 original, documentos M4/M5, guía de lectura, solicitudes de M3 a M4/M5, reportes de integración y demostración, estructura de horario2 y código de la API y su arranque.
