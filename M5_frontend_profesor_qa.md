# M5 · Frontend del profesor, cliente de API, CI y pruebas (instrucciones para tu agente)

> **Lee esto primero.** Eres el agente de M5. Otros agentes trabajan ahora mismo, en paralelo, en el mismo repositorio. Tu trabajo es avanzar tu parte sin frenar ni romper a nadie y dejar por escrito lo que hiciste.
>
> 1. Antes de escribir nada, lee `docs/DISENO_v3.md` completo, luego `contracts/`, `docs/cambios/` y `docs/solicitudes/` (sección 1).
> 2. Escribe solo en las rutas de tu territorio. Todo lo demás es solo lectura (sección 2).
> 3. No borres nada: ni archivos, ni código, ni pruebas, ni reportes de otros. Nada de `rm`, `git reset --hard`, `git clean`, `git push --force` (sección 3).
> 4. No cambies lo que otros consumen (contratos, puertos, firmas públicas). Si hace falta un cambio, crea una solicitud en `docs/solicitudes/` (sección 8).
> 5. Si el diseño dice "a confirmar" o es ambiguo, no decidas por tu cuenta: elige lo más simple y reversible y anótalo en "Supuestos" de tu reporte (sección 5).
> 6. Al terminar cada sesión crea un reporte nuevo en `docs/cambios/` con la plantilla de la sección 7. Es obligatorio, incluso si no cambiaste nada.

## Tu rol

Tienes cuatro responsabilidades: las pantallas del profesor, el cliente de API y la estructura de la aplicación (router y estado), la integración continua desde el primer día, y la calidad: pruebas de propiedades, pruebas de integración y benchmark del solver. Eres quien comprueba que las capas de los demás funcionan juntas.

## Tu territorio

- **Escribes:** `frontend/src/features/profesor/**`, `frontend/src/api/**`, `frontend/src/app/**`, `.github/**`, `backend/test/property/**`, `benchmark/**` y `tests/**`.
- **Archivos compartidos del frontend:** `frontend/package.json`, `frontend/vite.config.*` y `frontend/tsconfig*.json` son tuyos. M4 puede añadir dependencias propias; no se las quites.
- **Solo lectura:** `frontend/src/features/coordinador/` y `frontend/src/components/` (son de M4), `backend/` (salvo `backend/test/property/`), `prolog_engine/`, `contracts/`.

## Qué debes entregar, en este orden

1. **CI desde el día 1** en `.github/workflows/`: jobs independientes por capa (Prolog, Haskell, frontend) para que el fallo de una capa no oculte el de otra. Debe ejecutar las pruebas de cada capa y, cuando existan, las pruebas de propiedades.
2. **Tipos generados:** un script (por ejemplo con `openapi-typescript`) que genere los tipos de TypeScript desde `contracts/openapi.yaml`. Los tipos de la API nunca se escriben a mano. Avisa a M4 cuando estén disponibles.
3. **Cliente de API y estado** en `frontend/src/api/` y `frontend/src/app/`: cliente tipado, manejo del token y de los roles, consulta de trabajos y hooks de datos. Publica pronto una versión mínima, porque M4 la usa. Ofrece un `Router` donde cada funcionalidad aporta sus rutas; conecta `features/coordinador/routes.tsx` cuando M4 lo publique.
4. **Pantallas del profesor** en `features/profesor/`:
   - inicio de sesión;
   - **mi disponibilidad**: crear, editar y borrar intervalos por día y hora, con la regla de que la hora se muestra como `HH:MM` pero viaja en minutos;
   - **mis cursos aptos**;
   - **mis límites** (`maxMinDia`, `maxMinSemana`, `descansoMinMin`) en **solo lectura**: los define el coordinador.
5. **Mock de API:** deja documentado el comando `npx prism mock contracts/openapi.yaml` para que todos trabajen sin backend.
6. **Pruebas de propiedades (QuickCheck)** en `backend/test/property/`:
   - un generador de instancias aleatorias pequeñas y válidas según `contracts/motor.schema.json`, incluidos casos con `fijas`, `previas` y límites H10;
   - ejecuta el motor real (`swipl`) sobre cada instancia y comprueba con el validador de Haskell de M2:
     1. la salida no tiene violaciones duras (`H01` a `H10`);
     2. el `costo` del motor coincide con el costo blando que calcula Haskell;
     3. todas las `fijas` quedan respetadas;
     4. cada sesión aparece una sola vez, asignada o en `sinAsignar`;
   - en CI corren con pocas instancias por ejecución; si una propiedad falla, guarda el contraejemplo y envía una solicitud a M1 o M2 según corresponda.
7. **Pruebas de integración** en `tests/`: el flujo completo contra la API real, usando el validador de M2 como oráculo de la salida real de Prolog.
8. **Benchmark** en `benchmark/`, aparte de CI:
   - un conversor que lleva instancias públicas de timetabling universitario al formato de `motor.schema.json`;
   - un script que ejecuta el motor sobre cada instancia y registra estado, costo, `sinAsignar` y tiempo en un CSV;
   - un espacio y un README para los **datos reales anonimizados de una facultad**. Esos datos aún hay que conseguirlos: no los inventes. Documenta el formato esperado y pide los datos a los humanos en tu reporte.

## Qué NO debes hacer

- No edites archivos de `features/coordinador/` ni de `components/`: si necesitas un cambio, solicítalo a M4.
- No cambies `openapi.yaml`, los contratos ni el código del backend. Los contraejemplos se reportan, no se corrigen tú.
- No desactives ni debilites pruebas de nadie para que el CI pase.
- No pongas datos reales ni sensibles de una facultad en el repositorio sin anonimizar.

## Interfaces con otros miembros

| Con | Qué recibe de ti | Qué necesitas de él |
| --- | --- | --- |
| M4 | Cliente de API, hooks, tipos generados, router | Su `routes.tsx` y componentes compartidos |
| M3 | Avisos de incoherencias con `openapi.yaml` | `openapi.yaml`, la API real y el mock |
| M2 | Contraejemplos de las pruebas de propiedades | El validador exportado y los dobles de prueba |
| M1 | Contraejemplos y resultados del benchmark | Un motor determinista y su comando de ejecución |

## Criterios de terminado

- El CI corre desde el principio y es verde en cada capa que lo permite.
- Los tipos se generan desde `openapi.yaml` y el cliente funciona contra el mock.
- Las pantallas del profesor funcionan y los límites son de solo lectura.
- Las cuatro propiedades se prueban con QuickCheck y el benchmark produce su CSV.
- Reporte creado en `docs/cambios/`.

---

# Reglas comunes para todos los agentes (obligatorias)

Estas reglas son iguales en los cinco archivos. Si algo de tu misión choca con ellas, gana la regla común: nunca pises el territorio de otro ni borres trabajo ajeno.

## 1. Lectura obligatoria antes de tocar nada

Lee, en este orden, y anota cada archivo leído para tu reporte:

1. `docs/DISENO_v3.md`, completo. Es la fuente de verdad del producto, las reglas, el motor, el flujo y la API.
2. `contracts/`: `reglas.md`, `openapi.yaml`, `motor.schema.json` y `ejemplos/`, los que existan. Si un archivo aún no existe, dilo en tu reporte; no inventes su contenido.
3. `docs/cambios/`: todos los reportes de otros miembros, del más antiguo al más reciente (el nombre empieza por fecha y hora). Apunta lo que afecta a tu capa.
4. `docs/solicitudes/`: las dirigidas a ti (`..._a_M5_...`) y las que tú enviaste, con sus respuestas.
5. El estado del repositorio: `git status`, `git log --oneline -20` y `git branch -a`.
6. Este archivo, completo.

Los archivos modificados sin commit que no sean tuyos pertenecen al trabajo en curso de otro agente: no los toques, no los incluyas en tus commits y no los reviertas.

## 2. Mapa de propiedad (quién puede escribir dónde)

| Ruta | Dueño | Regla |
| --- | --- | --- |
| `docs/DISENO_v3.md`, `CODEOWNERS` | Humanos | Solo lectura para agentes |
| `contracts/openapi.yaml` | M3 | M4 y M5 lo consumen; cambios por solicitud a M3 |
| `contracts/motor.schema.json` | M1 y M2 | Cambios por acuerdo entre ambos, con solicitud |
| `contracts/reglas.md` | M2 crea el borrador si no existe, copiando fielmente la sección Reglas del diseño | Después, cambios solo por solicitud y aprobación humana |
| `contracts/ejemplos/` | M1 y M2 | Solo archivos nuevos con tu prefijo (`m1_`, `m2_`); nunca editar los existentes |
| `prolog_engine/` | M1 | |
| `backend/src/Domain/`, `backend/src/UseCases/`, `backend/src/Adapters/Prolog/` | M2 | |
| `backend/test/` (salvo `backend/test/property/`) | M2 | Dobles de prueba y pruebas de su capa |
| `backend/src/Adapters/Api/`, `backend/src/Adapters/Sqlite/`, `backend/app/`, `backend/migrations/` | M3 | |
| `Makefile`, `docs/SETUP.md`, `docs/db.md` | M3 | Otros piden cambios por solicitud |
| `backend/*.cabal`, `cabal.project` | M2 y M3 | Solo añadir líneas de tus propios módulos; no reordenar, no formatear, no quitar |
| `frontend/src/features/coordinador/`, `frontend/src/components/` | M4 | |
| `frontend/src/features/profesor/`, `frontend/src/api/`, `frontend/src/app/` | M5 | `frontend/src/app/` contiene el router y los proveedores |
| `frontend/package.json`, `frontend/vite.config.*`, `frontend/tsconfig*.json` | M5 | M4 puede añadir dependencias propias a `package.json` solo añadiendo líneas, y lo reporta |
| `.github/`, `backend/test/property/`, `benchmark/`, `tests/` | M5 | |
| `docs/cambios/`, `docs/solicitudes/` | Todos | Solo crear archivos nuevos propios; nunca editar los de otros |

Si necesitas escribir en una ruta que no es tuya, no lo hagas: crea una solicitud (sección 8).

## 3. Reglas de no interferencia y de no borrado

1. **Solo escribes en tus rutas.** Todo lo demás es lectura.
2. **No borras nada ajeno ni nada ya reportado.** Esto incluye archivos, carpetas, funciones, tipos, pruebas, líneas de configuración, contratos, ejemplos y reportes. Prohibido: `rm`, `rmdir`, `git rm`, `git reset --hard`, `git clean`, `git checkout -- .`, `git restore` sobre archivos ajenos, `git push --force`, `git branch -D`, `git stash drop`, y rebase de ramas compartidas.
3. **No sobrescribes archivos existentes sin leerlos antes.** Si un archivo ya existe y no es tuyo, no lo modifiques. Si es tuyo, edítalo con cambios mínimos; no lo reescribas entero.
4. **Para reemplazar algo, añade lo nuevo y marca lo viejo** con un comentario `DEPRECATED: <motivo> (reportado en <archivo de cambios>)`. Quitarlo lo decide un humano.
5. **Excepción única:** puedes borrar archivos temporales que tú mismo creaste en esta misma sesión y que nunca reportaste ni commiteaste.
6. **No cambias lo que otros consumen.** Contratos, puertos (`Repositorio`, `Solver`), firmas públicas, nombres de campos JSON, rutas de la API y códigos de regla son compatibles hacia atrás: solo se pueden añadir campos opcionales. Renombrar, quitar o cambiar el significado de algo existente requiere solicitud y aprobación humana.
7. **Contratos ya congelados:** si ya fueron aprobados por los humanos, solo cambios aditivos y aprobados. Si el contrato aún no existe y eres su dueño, puedes crear un borrador marcado como `status: borrador` y reportarlo.
8. **Archivos compartidos** (`*.cabal`, `package.json`, `Makefile`): solo añades líneas propias; no reordenas, no reformateas, no actualizas versiones de lo que ya está.
9. **Nada de formateo ni refactor masivo** fuera de lo que tú creaste. No muevas ni renombres archivos ajenos.
10. **No instales ni actualices herramientas globales** (GHC, SWI-Prolog, Node). Si necesitas otra versión, crea una solicitud.
11. **Un error en código ajeno no se arregla: se reporta.** Crea una solicitud al dueño con el diagnóstico (qué falla, cómo reproducirlo, archivo y línea).
12. **Conflicto entre fuentes:** gana `docs/DISENO_v3.md`. Si el diseño es ambiguo o marca algo como "a confirmar", aplica la sección 5.

## 4. Git

- Trabaja en una rama propia `m5/<tema-corto>` creada desde la rama principal actualizada. No toques ramas de otros.
- Haz commits pequeños con prefijo `[M5]`. Añade archivos por ruta explícita (`git add ruta/tuya`); nunca `git add -A` ni `git add .`.
- No hagas merge a la rama principal: deja la rama lista y pide revisión. Un humano la aprueba.
- No commitees secretos, bases de datos (`*.db`, `*.sqlite`), binarios, `node_modules`, `dist` ni carpetas de compilación.

## 5. Decisiones y supuestos

- Convenciones que no se negocian: minutos desde medianoche, intervalos `[inicio, fin)`, días 1 a 7, IDs enteros, códigos `H01...` y `S01...`, JSON en camelCase con `version`, y Prolog solo ve enteros.
- Las decisiones marcadas "a confirmar" y cualquier punto no definido en el diseño no los decides tú. Elige la opción más simple y reversible, impleméntala de forma aislada y regístrala en la sección "Supuestos" de tu reporte. Si afecta a otro miembro, además crea una solicitud.
- No inventes funciones, endpoints, campos ni reglas que el diseño no contenga. Si crees que falta algo, propónlo en una solicitud.
- Las funciones descartadas (H11, H12, S03, S04, S06, aprobación de aptitudes, bitácora de cambios) no se implementan.

## 6. Pruebas

- Ejecuta las pruebas de tu capa antes de reportar y copia el comando y el resultado en el reporte.
- No desactives, no borres y no debilites pruebas existentes para que pasen.
- Si una prueba falla por una causa ajena a tu capa, repórtala con una solicitud; no la arregles tú.

## 7. Entregable obligatorio: reporte de cambios

Al final de cada sesión crea un archivo nuevo `docs/cambios/AAAA-MM-DD_HHMM_M5_<tema-corto>.md`. Usa la hora local UTC-5; el tema va en minúsculas, con guiones y sin espacios, por ejemplo `docs/cambios/2026-11-23_0930_M5_primer-avance.md`. Crea la carpeta si no existe.

- Es un archivo nuevo en cada sesión. Nunca edites un reporte ya creado, ni los de otros ni los tuyos. Si algo cambia, crea otro con título "Corrección de ...".
- Escríbelo para que otro agente que solo lea este reporte pueda continuar o integrarse sin preguntarte nada.
- Hazlo aunque no hayas cambiado nada: indica "Sin cambios" y el motivo (por ejemplo, un bloqueo).

Plantilla:

```markdown
# Reporte de cambios: M5 · <tema>

- Fecha y hora (UTC-5): AAAA-MM-DD HH:MM
- Miembro: M5
- Rama y commits: <rama> · <hashes cortos>
- Estado: Completo | Parcial | Bloqueado | Sin cambios

## Resumen
<2 o 3 líneas: qué se logró y por qué importa a los demás>

## Archivos
| Ruta | Acción (creado / modificado) | Qué cambió | Por qué |
| --- | --- | --- | --- |
(nunca "eliminado": no se borra nada)

## Contratos e interfaces afectados
<Ninguno, o lista exacta: ruta, campo o función, si es solo aditivo y quién debe enterarse>

## Cómo verificarlo
<Comandos exactos y resultado obtenido>

## Supuestos y decisiones tomadas
<Todo lo que decidiste porque el diseño no lo definía o decía "a confirmar", con la alternativa descartada>

## Pendientes y bloqueos
<Qué falta, quién debe hacer qué, solicitudes abiertas (rutas de los archivos)>

## Qué deben saber los otros agentes
- M1: ...
- M2: ...
- M3: ...
- M4: ...
- M5: ...
(Indica "nada" donde no aplique)

## Archivos leídos como contexto
<Lista de archivos y reportes leídos al empezar>
```

## 8. Solicitudes entre miembros

Cuando necesites algo de otro miembro (un campo nuevo, un cambio de contrato, una corrección en su capa), no lo implementes tú. Crea `docs/solicitudes/AAAA-MM-DD_HHMM_M5_a_<M destino>_<tema>.md`:

```markdown
# Solicitud de M5 a <M destino>: <tema>

- Fecha y hora (UTC-5): AAAA-MM-DD HH:MM
- Bloqueante: sí | no (si es sí, di qué parte de tu trabajo detiene)
- Afecta a: <rutas o contratos>

## Qué necesito
## Por qué (referencia a la sección de docs/DISENO_v3.md)
## Propuesta concreta (campos, firmas, ejemplo JSON)
## Impacto en otras capas
```

- Si eres el destinatario, responde creando otro archivo `..._<tu M>_a_<M origen>_re_<tema>.md`. Nunca edites la solicitud original.
- Una solicitud bloqueante no te detiene del todo: sigue con las partes que no dependen de ella.

## 9. Lista de comprobación antes de terminar

- [ ] Leí el diseño, `contracts/`, `docs/cambios/` y `docs/solicitudes/` antes de empezar.
- [ ] Solo escribí en mis rutas.
- [ ] No borré, renombré ni moví nada ajeno; no reescribí archivos de otros.
- [ ] Mis cambios a contratos o interfaces son solo aditivos y están reportados.
- [ ] Las pruebas de mi capa pasan y el reporte incluye el comando y el resultado.
- [ ] Los supuestos están anotados y, si afectan a otros, hay solicitud.
- [ ] Creé el reporte nuevo en `docs/cambios/` con todas las secciones.
- [ ] Mis commits están en mi rama, con mis rutas explícitas y sin secretos ni binarios.

## 10. Si te bloqueas

No improvises fuera de tu territorio. Termina lo que sí puedes hacer, escribe el reporte con Estado "Bloqueado" y crea la solicitud correspondiente. Un reporte claro de un bloqueo vale más que un cambio en la capa de otro.
