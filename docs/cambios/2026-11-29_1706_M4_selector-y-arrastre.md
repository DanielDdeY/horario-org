# Selector de sesiones simultáneas y arrastre

- Fecha de Lima, 29 de noviembre de 2026.
- Estado, cambios implementados y verificados.

## Cambios

- `frontend/index.html` incorpora el modal de sesiones de una hora y la revisión de movimientos con conflictos.
- `frontend/js/organizador.js` muestra una tarjeta por celda y un botón con el total y el signo + cuando hay varias sesiones. El selector incluye las clases que continúan desde una hora anterior. La elección se aplica a los bloques de la sesión y se guarda por horario en el navegador.
- El coordinador puede arrastrar una tarjeta a una celda vacía. Se conservan el profesor, el aula, la duración y la fijación. Se usa el caso de uso existente de mover una asignación, que registra el origen manual.
- Antes de guardar se consulta la simulación del backend. Si se detectan conflictos, el movimiento queda pendiente de la decisión del coordinador en un modal. Cancelar conserva las posiciones originales.
- `frontend/css/organizador.css` incorpora el contador, los estados de arrastre y las tarjetas del selector.

## Verificación

- Sintaxis de JavaScript y las 18 pruebas originales del frontend correctas.
- Navegador con el backend y Prolog reales. Se generó un ejemplo con dos sesiones simultáneas, se abrió el selector y se eligió Programación. La tabla mostró una sola sesión y su continuación.
- Se arrastró Programación entre días y luego a otra hora. Tras recargar, la asignación conservó su nueva ubicación.
- Una verificación temporal de las funciones y manejadores del frontend comprobó los intervalos semiabiertos, las continuaciones, el aislamiento de la selección entre versiones y que un movimiento con conflictos solo se simula hasta que el coordinador decida guardarlo.

## Decisiones de interfaz

El arrastre usa las celdas vacías como destino. Al arrastrar desde la continuación de una clase se conserva el desplazamiento respecto al comienzo, para mover el bloque completo. El contador incluye todas las sesiones activas de esa hora. Elegir una tarjeta del modal cambia su representación visual.

## Contexto leído

La solicitud y la imagen del usuario, el HTML, CSS y JavaScript del organizador y las operaciones existentes de simulación y edición de asignaciones.
