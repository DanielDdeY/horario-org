# Demostración integrada de M1, M2 y M3

La demostración del 29 de noviembre de 2026 ejecutó la API Haskell, los casos de uso de M2, el repositorio SQLite de M3 y el motor Prolog de M1 mediante HTTP real. Los datos son ficticios. El proyecto todavía carece de las pantallas de M4 y M5.

## Resultado observado

| Paso | Resultado |
| --- | --- |
| Inicio del servidor | Migración aplicada y coordinador de demostración creado. |
| Configuración y datos | Categoría Ingeniería, dos profesores, tres cursos y un aula de 40 plazas. Ambos profesores propusieron franjas y el coordinador las aprobó. |
| Generación asíncrona | Trabajo 1 terminado. Cuatro alternativas óptimas, horarios 1 a 4. Tiempo reportado por el motor de 2 ms. |
| Pendiente intencional | Cuatro sesiones asignadas y una pendiente. El tercer curso tenía 80 matriculados para un aula de 40 plazas. Haskell explicó H04 e identificó el curso y los dos profesores considerados. |
| Publicación incompleta | HTTP 409 al intentar publicar el horario 1 con esa sesión pendiente. |
| Cierre y modo completar | Se cerró la sesión de 80 matriculados mediante la API para continuar el ejemplo. Completar sobre el horario 1 creó el horario 5 con cuatro sesiones y cero pendientes. |
| Simulación de conflicto | Mover una sesión al mismo día y hora de otra devolvió H09 y los conflictos de solapamiento. La consulta posterior confirmó que las asignaciones originales seguían guardadas. |
| Publicación | El horario 5 se publicó correctamente. |
| Cambio de disponibilidad | Ana dejó su disponibilidad vacía. Las cuatro asignaciones publicadas se conservaron y aparecieron cuatro alertas. Se consultaron los avisos con las credenciales de ambos roles. |

## Horario publicado del ejemplo

| Día | Hora | Curso | Profesor | Aula |
| --- | --- | --- | --- | --- |
| Lunes | 08:00–09:00 | Cálculo | Ana | A-101 |
| Lunes | 09:00–10:00 | Programación | Ana | A-101 |
| Martes | 08:00–09:00 | Cálculo | Ana | A-101 |
| Martes | 09:00–10:00 | Programación | Ana | A-101 |

Luis también estaba habilitado. La primera solución eligió a Ana y las cuatro versiones quedaron guardadas. Este escenario no exige equilibrar carga entre profesores. Al finalizar, la disponibilidad vacía de Ana deja alertas visibles como parte de la demostración.

## Entorno y evidencia

- GHC 9.10.3, Stack 3.11.1 y SWI-Prolog 11.0.1 instalados en esta máquina.
- Compilación del ejecutable Haskell completada. Se usó una configuración temporal de Stack y se añadió el MSYS2 instalado al PATH del proceso. Las descargas requirieron reintentos.
- Las 14 ejecuciones parametrizadas de las pruebas del motor pasaron con el SWI-Prolog instalado.
- El servidor de demostración se inició en el puerto 8087 con el comando del motor confirmado por M1, desde la raíz del proyecto.
- La base SQLite y los resultados HTTP están en la carpeta temporal `C:\Users\Windows 10\AppData\Local\Temp\horario-demo-830cae44967a4155a6fcb95af20ef5fd`. `resultado.json` contiene los detalles consultados, la simulación y los avisos. `demostrar.py` reproduce el recorrido sobre una base nueva.
- Para la cuenta local del ejemplo se utilizó el usuario `demo-coordinador` y la contraseña `Demo-local-2026!`. Son credenciales exclusivas de la base ficticia.

## Pendientes observados

El recorrido confirma la integración de generación, persistencia y publicación en este escenario. Los acuerdos sobre stderr y la rama de error con tiempoMs todavía requieren alinear el adaptador Haskell y el esquema del motor. La prueba exitosa no cubre esas dos situaciones. Las pantallas y el flujo visual siguen a cargo de M4 y M5.

## Archivos consultados

Se revisaron `docs/SETUP.md`, `prolog_engine/README.md`, los reportes de M1 y M3, el archivo Cabal, la configuración de Stack, el arranque y las rutas de la API, la serialización JSON y el adaptador del proceso. El reporte conserva los resultados de esta demostración para el equipo.
