"use strict";

const $ = (selector) => document.querySelector(selector);
const dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const estado = { datos: null, usuario: -1, alternativas: [], horario: null, editando: null, ocupado: false,
  selecciones: {}, arrastre: null, movimientoPendiente: null, soloEspeciales: false };
const memoria = "horario-organizador.demo.v1";
const hora = (minutos) => String(Math.floor(minutos / 60)).padStart(2, "0") + ":" + String(minutos % 60).padStart(2, "0");
const escapar = (texto) => String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function ejemplo(tipo) {
  if (tipo === "especiales") return EscenarioAulasEspeciales.crear(EscenarioMasivo.crearAleatorio(EscenarioMasivo.crear(ejemploSesentaSesiones())));
  if (tipo === "aleatorio") return EscenarioMasivo.crearAleatorio(EscenarioMasivo.crear(ejemploSesentaSesiones()), Number($("#semillaEscenario").value));
  if (tipo === "masivo") return EscenarioMasivo.crear(ejemploSesentaSesiones());
  if (tipo === "sesenta") return ejemploSesentaSesiones();
  if (tipo === "respaldo") return {
    configuracion: { diasActivos: [1, 2, 3, 4, 5, 6], inicioDiaMin: 480, finDiaMin: 1350, turnoMin: 30,
      recesos: [], pesos: { hueco: 1, piso: 0, edificio: 0, estabilidad: 5 }, toleranciaHuecoMin: 0,
      consecutivoMaxMin: 30, timeoutSeg: 5,
      organizacionDocente: { permitirTurnoContrario: true, horarios: GruposDocentes.horarios() } },
    aulas: [{ codigo: "A-101", capacidad: 40, edificio: "A", piso: 1, tipo: "teoria" }],
    profesores: GruposDocentes.repartir([
      { nombre: "Ana · turno M", cursos: [0], franjas: [
        { dia: 1, inicioMin: 480, finMin: 540 }, { dia: 1, inicioMin: 1080, finMin: 1200 }] },
      { nombre: "Luis · turno N", cursos: [1], franjas: [
        { dia: 1, inicioMin: 480, finMin: 540 }, { dia: 1, inicioMin: 1080, finMin: 1140 }] },
    ]),
    cursos: [
      { codigo: "R-M", nombre: "Carga con respaldo nocturno", matriculados: 30, grupos: [1],
        sesiones: Array.from({ length: 3 }, () => ({ duracionMin: 60, tipoAula: "teoria" })) },
      { codigo: "R-N", nombre: "Carga con respaldo matutino", matriculados: 30, grupos: [2],
        sesiones: Array.from({ length: 2 }, () => ({ duracionMin: 60, tipoAula: "teoria" })) },
    ],
  };
  const franjas = [1, 2, 3, 4, 5].map((dia) => ({ dia, inicioMin: 480, finMin: 780 }));
  return {
    configuracion: {
      diasActivos: [1, 2, 3, 4, 5], inicioDiaMin: 480, finDiaMin: 780, turnoMin: 60,
      recesos: [], pesos: { hueco: 1, piso: 2, edificio: 10, estabilidad: 5 },
      toleranciaHuecoMin: 0, consecutivoMaxMin: 30, timeoutSeg: 5,
    },
    aulas: [
      { codigo: "A-101", capacidad: 40, edificio: "A", piso: 1, tipo: "teoria" },
      { codigo: "LAB-201", capacidad: 25, edificio: "A", piso: 2, tipo: "laboratorio" },
    ],
    profesores: [
      { nombre: "Ana Torres", franjas, cursos: [0, 1] },
      { nombre: "Luis Ramos", franjas: franjas.slice(1), cursos: [0, 1, 2] },
    ],
    cursos: [
      { codigo: "MAT101", nombre: "Cálculo", matriculados: 30, grupos: [1], sesiones: [{ duracionMin: 120, tipoAula: "teoria" }, { duracionMin: 120, tipoAula: "teoria" }] },
      { codigo: "FIS101", nombre: "Física", matriculados: tipo === "capacidad" ? 80 : 30, grupos: [tipo === "grupos" ? 1 : 2], sesiones: [{ duracionMin: 60, tipoAula: "teoria" }, { duracionMin: 60, tipoAula: "teoria" }] },
      { codigo: "PRO101", nombre: "Programación", matriculados: 20, grupos: [3], sesiones: [{ duracionMin: 120, tipoAula: "laboratorio" }] },
    ],
  };
}

function ejemploSesentaSesiones() {
  const diasActivos = [1, 2, 3, 4, 5, 6];
  const nombresCursos = [
    "Cálculo I", "Álgebra lineal", "Física I", "Programación I", "Estadística",
    "Comunicación", "Química", "Bases de datos", "Investigación", "Economía",
    "Cálculo II", "Física II", "Redes", "Ética profesional", "Gestión de proyectos",
    "Electrónica", "Matemática discreta", "Sistemas operativos", "Contabilidad",
    "Diseño digital", "Lógica", "Ingeniería de software", "Inglés", "Simulación",
    "Métodos numéricos", "Emprendimiento",
  ];
  const nombresProfesores = [
    "Ana Torres", "Luis Ramos", "Carla Mendoza", "Diego Salazar", "Elena Ríos",
    "Fernando Vega", "Gabriela Castro", "Hugo Paredes", "Inés Flores", "Jorge Núñez",
  ];
  const cursos = nombresCursos.map((nombre, i) => ({
    codigo: "CUR" + String(i + 1).padStart(3, "0"), nombre,
    matriculados: i % 4 === 3 ? 24 : 30 + (i % 3) * 5,
    grupos: [Math.floor(i / 3) + 1],
    sesiones: [120, i % 3 === 0 ? 60 : 120].map((duracionMin) => ({
      duracionMin, tipoAula: i % 4 === 3 ? "laboratorio" : "teoria",
    })),
  }));
  const profesores = nombresProfesores.map((nombre, i) => ({
    nombre,
    franjas: diasActivos.filter((dia) => dia !== (i % 5) + 1).map((dia) => ({
      dia, inicioMin: i % 2 === 0 ? 480 : 510, finMin: 1350,
    })),
    cursos: cursos.flatMap((_, indice) => indice % 10 === i ||
      (indice % 5 === 0 && (indice + 1) % 10 === i) ? [indice] : []),
  }));
  const especial = (codigo, nombre, matriculados, tipoAula, grupo) => ({
    codigo, nombre, matriculados, grupos: [grupo],
    sesiones: [{ duracionMin: 120, tipoAula }, { duracionMin: 120, tipoAula }],
  });
  cursos.push(
    especial("CAP150", "Conferencia con 150 alumnos (dato informativo)", 150, "teoria", 90),
    especial("CLI001", "Práctica clínica (equipamiento informativo)", 20, "clinica", 91),
    especial("DIS001", "Seminario sin franja suficiente", 20, "teoria", 92),
    especial("LUN001", "Dos sesiones que compiten por la misma franja", 20, "teoria", 93),
  );
  profesores[0].cursos.push(26);
  profesores[1].cursos.push(27);
  profesores.push(
    { nombre: "Raúl Medina", cursos: [28], franjas: diasActivos.map((dia) => ({ dia, inicioMin: 480, finMin: 510 })) },
    { nombre: "Diana Fuentes", cursos: [29], franjas: [{ dia: 2, inicioMin: 1110, finMin: 1230 }] },
  );
  return {
    configuracion: {
      diasActivos, inicioDiaMin: 480, finDiaMin: 1350, turnoMin: 30,
      organizacionDocente: { permitirTurnoContrario: true, horarios: GruposDocentes.horarios() },
      recesos: [],
      pesos: { hueco: 1, piso: 2, edificio: 10, estabilidad: 5 },
      toleranciaHuecoMin: 0, consecutivoMaxMin: 30, timeoutSeg: 10,
    },
    aulas: [
      { codigo: "A-101", capacidad: 40, edificio: "A", piso: 1, tipo: "teoria" },
      { codigo: "A-102", capacidad: 50, edificio: "A", piso: 1, tipo: "teoria" },
      { codigo: "A-201", capacidad: 60, edificio: "A", piso: 2, tipo: "teoria" },
      { codigo: "B-101", capacidad: 40, edificio: "B", piso: 1, tipo: "teoria" },
      { codigo: "B-202", capacidad: 50, edificio: "B", piso: 2, tipo: "teoria" },
      { codigo: "C-301", capacidad: 60, edificio: "C", piso: 3, tipo: "teoria" },
      { codigo: "LAB-A", capacidad: 30, edificio: "A", piso: 2, tipo: "laboratorio" },
      { codigo: "LAB-B", capacidad: 30, edificio: "B", piso: 1, tipo: "laboratorio" },
    ],
    profesores: GruposDocentes.repartir(profesores),
    cursos: cursos.map((curso) => ({ ...curso, sesiones: GruposDocentes.sesionesDeUnaHora(curso.sesiones) })),
  };
}

function cambiarEjemplo() {
  $("#sorteoPanel").hidden = $("#escenario").value !== "aleatorio";
  if ($("#escenario").value === "aleatorio" && !$("#semillaEscenario").checkValidity()) {
    throw new Error("La semilla debe ser un entero entre 0 y 4294967295.");
  }
  const datos = ejemplo($("#escenario").value);
  if ($("#escenario").value === "disponibilidad") {
    datos.profesores[1].cursos = [0, 1];
    datos.profesores.push({ nombre: "Noelia Díaz", cursos: [2],
      franjas: [1, 2, 3, 4, 5].map((dia) => ({ dia, inicioMin: 480, finMin: 510 })) });
  }
  $("#datos").value = JSON.stringify(datos, null, 2);
  $("#alcanceSimulacion").textContent = datos.reglasAulas ?
    "Se respetan disponibilidad, grupos y ocupación de aulas. Las aulas especiales requieren permiso de curso y profesor." :
    "Se respetan disponibilidad y grupos docentes. El ejemplo incluye los almuerzos P/S de 30 minutos. Aulas, equipos y alumnos son informativos.";
}

async function api(ruta, metodo = "GET", cuerpo, profesorId = null) {
  const cabecera = profesorId ? "Demo profesor:" + profesorId : "Demo coordinador";
  const respuesta = await fetch("/api" + ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json", Authorization: cabecera },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const texto = await respuesta.text();
  let datos;
  try { datos = texto ? JSON.parse(texto) : null; } catch { throw new Error("El servidor devolvió una respuesta ilegible."); }
  if (!respuesta.ok) {
    const detalles = datos?.detalles?.map((d) => d.detalle || d.mensaje || JSON.stringify(d)).join("\n");
    throw new Error((datos?.mensaje || "La operación falló.") + (detalles ? "\n" + detalles : ""));
  }
  return datos;
}

function mensaje(texto, error = false) {
  $("#mensaje").hidden = !texto;
  $("#mensaje").textContent = texto;
  $("#mensaje").classList.toggle("error", error);
}

async function ejecutar(accion) {
  if (estado.ocupado) return;
  estado.ocupado = true;
  actualizarControles();
  try { await accion(); } catch (error) {
    mensaje(error.message, true);
    if ($("#editar").open) $("#revision").textContent = error.message;
    if ($("#confirmarArrastre").open) $("#conflictosArrastre").textContent = error.message;
  }
  finally { estado.ocupado = false; actualizarControles(); }
}

function actualizarControles() {
  $("#cargar").disabled = estado.ocupado;
  $("#generar").disabled = estado.ocupado || !estado.datos;
  $("#cambiarUsuario").disabled = estado.ocupado;
  $("#recargar").disabled = estado.ocupado;
  $("#filtrarEspeciales").disabled = estado.ocupado;
  $("#guardarDisponibilidad").disabled = estado.ocupado;
  $("#grilla").classList.toggle("is-busy", estado.ocupado);
  $("#guardarArrastre").disabled = estado.ocupado;
  $("#nuevoSorteo").disabled = estado.ocupado;
  $("#semillaEscenario").disabled = estado.ocupado;
}

function guardarMemoria() {
  try { localStorage.setItem(memoria, JSON.stringify({ datos: estado.datos, alternativas: estado.alternativas, horarioId: estado.horario?.id, selecciones: estado.selecciones })); }
  catch { /* La demostración también funciona sin almacenamiento del navegador. */ }
}

function validarEjemplo(datos) {
  if (!datos.configuracion || !Array.isArray(datos.aulas) || !Array.isArray(datos.cursos) || !Array.isArray(datos.profesores)) {
    throw new Error("El ejemplo necesita configuración, aulas, cursos y profesores.");
  }
  if (!datos.cursos.length || !datos.profesores.length) throw new Error("Incluye al menos un curso y un profesor.");
  for (const profesor of datos.profesores) {
    if (!Array.isArray(profesor.cursos) || !Array.isArray(profesor.franjas) ||
      profesor.cursos.some((i) => !Number.isInteger(i) || !datos.cursos[i])) {
      throw new Error("Cada profesor necesita franjas y cursos indicados por su posición en la lista, empezando en 0.");
    }
  }
}

async function buscarCatalogoExistente(entrada) {
  if (EscenarioMasivo.catalogoCompatible(entrada, estado.datos)) return estado.datos;
  const [docentes, materias] = await Promise.all([api("/profesores"), api("/cursos")]);
  const categorias = [...new Set(docentes.profesores.map((p) => p.categoriaId))].sort((a, b) => b - a);
  for (const categoria of categorias) {
    const profesores = entrada.profesores.map((p) => docentes.profesores.find((d) => d.categoriaId === categoria && d.nombre === p.nombre));
    const cursos = entrada.cursos.map((c) => materias.cursos.find((m) => m.categoriaId === categoria &&
      (m.codigo === c.codigo || m.codigo.startsWith(c.codigo + "-"))));
    if (profesores.every(Boolean) && (cursos.every(Boolean) ||
      (entrada.ampliarCatalogo && cursos.slice(0, entrada.cursosBase).every(Boolean)))) return { profesores, cursos };
  }
  throw new Error("Carga primero el escenario de 119 profesores para reutilizar sus profesores y cursos.");
}

async function cargarEscenario() {
  const entrada = JSON.parse($("#datos").value);
  validarEjemplo(entrada);
  const periodoId = Date.now();
  const sufijo = String(periodoId);
  mensaje("Registrando el escenario y sus franjas aprobadas…");
  const catalogo = entrada.reutilizarCatalogo ? await buscarCatalogoExistente(entrada) : null;
  const categoria = catalogo ? { id: catalogo.profesores[0].categoriaId } : await api("/categorias", "POST", { nombre: "Prueba " + sufijo });
  let configuracion = await api("/configuracion", "PUT", { ...entrada.configuracion,
    organizacionDocente: null, politicaAulas: null, periodoId });
  const aulas = [];
  for (const aula of entrada.aulas) {
    const guardada = await api("/aulas", "POST", { ...aula, codigo: aula.codigo + "-" + sufijo, tipo: aula.tipo + "-" + sufijo });
    aulas.push({ ...guardada, etiqueta: aula.codigo });
  }
  const cursos = [];
  const sesiones = [];
  for (const curso of entrada.cursos) {
    mensaje("Registrando cursos: " + (cursos.length + 1) + " de " + entrada.cursos.length + "…");
    const guardado = catalogo?.cursos[cursos.length] || await api("/cursos", "POST", { codigo: curso.codigo + "-" + sufijo, nombre: curso.nombre, categoriaId: categoria.id });
    cursos.push({ ...guardado, etiqueta: curso.codigo });
    const seccion = await api("/cursos/" + guardado.id + "/secciones", "POST", {
      periodoId, codigo: curso.codigo + "-A", matriculados: curso.matriculados, grupos: curso.grupos,
      sesiones: curso.sesiones.map((s) => ({ ...s, tipoAula: s.tipoAula + "-" + sufijo })),
    });
    sesiones.push(...seccion.sesiones.map((s) => ({ ...s, cursoId: guardado.id, curso: curso.nombre })));
  }
  const profesores = [];
  for (const profesor of entrada.profesores) {
    mensaje("Registrando profesores y franjas: " + (profesores.length + 1) + " de " + entrada.profesores.length + "…");
    const guardado = catalogo ? catalogo.profesores[profesores.length] : await api("/profesores", "POST", { nombre: profesor.nombre, categoriaId: categoria.id });
    profesores.push({ ...guardado, grupo: profesor.grupo });
    for (const indice of profesor.cursos) {
      if (!profesor.franjas.length) continue;
      const propuesta = await api("/profesores/" + guardado.id + "/propuestas", "POST", {
        cursoId: cursos[indice].id, periodoId, franjas: profesor.franjas,
      }, guardado.id);
      await api("/propuestas/" + propuesta.id + "/aprobar", "POST");
    }
  }
  if (entrada.configuracion.organizacionDocente) {
    const politicaAulas = entrada.reglasAulas ? {
      aulasDisponibles: entrada.reglasAulas.aulasDisponiblesIndices.map((i) => aulas[i].id),
      cursosEspeciales: entrada.reglasAulas.cursosEspecialesIndices.map((i) => cursos[i].id),
      aulasEspeciales: entrada.reglasAulas.aulasEspeciales.map((a) => ({ aulaId: aulas[a.aulaIndice].id,
        permisos: a.permisos.map((p) => ({ cursoId: cursos[p.cursoIndice].id, profesorId: profesores[p.profesorIndice].id })) })),
    } : null;
    configuracion = await api("/configuracion", "PUT", { ...entrada.configuracion, periodoId,
      politicaAulas,
      organizacionDocente: { ...entrada.configuracion.organizacionDocente,
        profesores: GruposDocentes.repartir(profesores).map((p) => ({ profesorId: p.id, ...p.grupo })) } });
  }
  estado.datos = { periodoId, configuracion, aulas, cursos, sesiones, profesores, prueba: entrada.prueba,
    reutilizoCatalogo: !!catalogo };
  estado.alternativas = [];
  estado.horario = null;
  estado.selecciones = {};
  estado.usuario = -1;
  $("#modo").value = "cero";
  $("#baseInfo").textContent = "Para conservar o completar, selecciona primero un horario.";
  $("#trabajo").textContent = "";
  guardarMemoria();
  pintarDatos();
  pintarResultado();
  mensaje("Escenario cargado. Ya puedes generar el horario.");
}

function pintarDatos() {
  const datos = estado.datos;
  if (!datos) return;
  $("#resumenDatos").textContent = datos.profesores.length + " profesores · " + datos.cursos.length + " cursos · " + datos.sesiones.length + " sesiones · " + datos.aulas.length + " aulas";
  if (datos.prueba) $("#resumenDatos").textContent += " · " + datos.prueba.cantidadM + " M / " + datos.prueba.cantidadN +
    " N · " + datos.prueba.cantidadLMV + " LMV / " + datos.prueba.cantidadMJS + " MJS · " +
    (datos.prueba.tipo === "especiales" ? datos.prueba.cursosEspeciales + " cursos en aulas especiales" :
      datos.prueba.tipo === "aleatorio" ? "Semilla " + datos.prueba.semilla + " · Sin conflictos preparados" : datos.prueba.conflictos.length + " casos de conflicto");
  if (datos.reutilizoCatalogo) $("#resumenDatos").textContent += datos.prueba?.tipo === "especiales" ?
    " · Mismos profesores · Catálogo ampliado" : " · Mismos profesores y cursos";
  $("#politicaAulasPanel").hidden = !datos.configuracion.politicaAulas;
  const politica = datos.configuracion.politicaAulas;
  $("#permisosAulas").innerHTML = politica ? politica.aulasEspeciales.map((a) => {
    const sala = datos.aulas.find((s) => s.id === a.aulaId);
    return '<details><summary>' + escapar(sala?.etiqueta || sala?.codigo) + '</summary><ul>' + a.permisos.map((p) =>
      '<li>' + escapar(datos.cursos.find((c) => c.id === p.cursoId)?.nombre) + ' · ' +
      escapar(datos.profesores.find((d) => d.id === p.profesorId)?.nombre) + '</li>').join('') + '</ul></details>';
  }).join('') : '';
  $("#timeout").value = datos.configuracion.timeoutSeg;
  $("#pesoHueco").value = datos.configuracion.pesos.hueco;
  $("#conexion").textContent = "Haskell + SQLite + Prolog";
  const plan = datos.configuracion.organizacionDocente;
  $("#gruposPanel").hidden = !plan;
  $("#gruposDocentes").innerHTML = plan ? '<table><thead><tr><th>Profesor</th><th>Grupo</th></tr></thead><tbody>' +
    plan.profesores.map((g) => '<tr><td>' + escapar(datos.profesores.find((p) => p.id === g.profesorId)?.nombre) +
      '</td><td>' + escapar(g.turno + " · " + g.dias + " · " + g.subgrupo) + '</td></tr>').join("") + '</tbody></table>' : "";
}

async function generar() {
  const datos = estado.datos;
  const modo = $("#modo").value;
  if (modo !== "cero" && !estado.horario) throw new Error("Genera y selecciona primero un horario base.");
  if (!$("#timeout").checkValidity() || !$("#pesoHueco").checkValidity()) throw new Error("Revisa el tiempo máximo y el peso de huecos.");
  datos.configuracion = await api("/configuracion", "PUT", {
    ...datos.configuracion, timeoutSeg: Number($("#timeout").value),
    pesos: { ...datos.configuracion.pesos, hueco: Number($("#pesoHueco").value) },
  });
  const solicitud = { periodoId: datos.periodoId, maxVersiones: Number($("#versiones").value), modo: modo === "completar" ? "completar" : "generar" };
  if (modo !== "cero") solicitud.baseHorarioId = estado.horario.id;
  if (modo === "conservar" || modo === "descartar") solicitud.politica = modo;
  const iniciado = await api("/horarios/generar", "POST", solicitud);
  mensaje("");
  $("#trabajo").textContent = "Trabajo " + iniciado.jobId + " en curso…";
  const limite = Date.now() + (datos.configuracion.timeoutSeg + 45) * 1000;
  let trabajo;
  do {
    await new Promise((resolve) => setTimeout(resolve, 300));
    trabajo = await api("/trabajos/" + iniciado.jobId);
    $("#trabajo").textContent = "Trabajo " + iniciado.jobId + " · " + trabajo.estado;
    if (trabajo.estado === "error") throw new Error(trabajo.error.mensaje + "\n" + (trabajo.error.detalles || []).map((d) => d.detalle || JSON.stringify(d)).join("\n"));
    if (Date.now() > limite) throw new Error("El trabajo continúa. Consulta su estado actualizando la página.");
  } while (trabajo.estado !== "terminado");
  estado.alternativas = trabajo.resultado.versiones;
  $("#trabajo").textContent += " · " + trabajo.resultado.tiempoMs + " ms del motor";
  await abrirHorario(estado.alternativas[0].horarioId);
  mensaje("Se encontraron " + estado.alternativas.length + " alternativas válidas. Selecciona una para compararlas.");
}

async function abrirHorario(id) {
  estado.horario = await api("/horarios/" + id);
  guardarMemoria();
  pintarResultado();
}

function pintarResultado() {
  const h = estado.horario;
  const esCoordinador = estado.usuario === -1;
  $("#vacio").hidden = !!h;
  $("#grilla").innerHTML = "";
  $("#alternativas").innerHTML = "";
  $("#metricas").hidden = !h;
  $("#puntajePanel").hidden = !h;
  $("#recargar").hidden = !h;
  const tieneEspeciales = !!h?.configuracion.politicaAulas?.aulasEspeciales.length;
  if (!tieneEspeciales) estado.soloEspeciales = false;
  $("#filtrarEspeciales").hidden = !tieneEspeciales;
  $("#filtrarEspeciales").setAttribute("aria-pressed", String(estado.soloEspeciales));
  $("#filtrarEspeciales").textContent = estado.soloEspeciales ? "Mostrar todas las aulas" : "Solo aulas especiales";
  $("#filtroInfo").hidden = !estado.soloEspeciales;
  $("#ayudaEdicion").hidden = !h || !esCoordinador;
  $("#pendientesPanel").hidden = !h;
  $("#conflictosPanel").hidden = !h || !h.violaciones.length;
  if (!h) {
    $("#resultadoInfo").textContent = "Las alternativas aparecerán aquí.";
    return;
  }
  $("#baseInfo").textContent = "Horario base seleccionado: " + h.id;
  $("#resultadoInfo").textContent = "Período de prueba · Horario " + h.id + " · " + (esCoordinador ? "Vista del coordinador" : estado.datos.profesores[estado.usuario].nombre);
  for (const version of estado.alternativas) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = "Versión " + version.numeroVersion + " · " + (version.estadoMotor === "optimo" ? "Óptima" : "Factible");
    boton.setAttribute("aria-pressed", String(version.horarioId === h.id));
    boton.addEventListener("click", () => ejecutar(() => abrirHorario(version.horarioId)));
    $("#alternativas").append(boton);
  }
  $("#metricas").innerHTML = [[h.asignaciones.length, "Asignadas"], [h.sinAsignar.length, "Pendientes"], [h.violaciones.length, "Conflictos"], [h.puntaje.total, "Costo blando"]]
    .map(([n, label]) => '<div class="metric"><strong>' + n + "</strong><span>" + label + "</span></div>").join("");
  if (h.configuracion.organizacionDocente) {
    const fuera = h.asignaciones.filter((a) => GruposDocentes.contrario(h.configuracion, a.profesorId,
      a.dia, a.inicioMin, estado.datos.sesiones.find((s) => s.id === a.sesionId).duracionMin)).length;
    $("#resultadoInfo").textContent += " · " + fuera + " sesiones en turno contrario";
  }
  const persona = esCoordinador ? null : estado.datos.profesores[estado.usuario].id;
  const asignaciones = asignacionesVisibles();
  $("#filtroInfo").textContent = "Solo laboratorios y salas de cómputo: " + asignaciones.length +
    " sesiones en esta vista. Los indicadores muestran los totales del horario completo.";
  const config = h.configuracion;
  const diasActivos = config.diasActivos;
  const cabecera = "<thead><tr><th>Hora</th>" + diasActivos.map((d) => "<th>" + dias[d - 1] + "</th>").join("") + "</tr></thead>";
  let filas = "";
  for (let inicio = config.inicioDiaMin; inicio < config.finDiaMin; inicio += config.turnoMin) {
    filas += "<tr><th>" + hora(inicio) + "</th>";
    for (const dia of diasActivos) {
      const clases = sesionesEnCelda(asignaciones, dia, inicio);
      const grupoPersona = config.organizacionDocente?.profesores.find((p) => p.profesorId === persona);
      const almuerzos = grupoPersona ? config.organizacionDocente.horarios
        .filter((g) => g.subgrupo === grupoPersona.subgrupo).flatMap((g) => g.recesos) : [];
      const receso = [...config.recesos, ...almuerzos].some((r) => inicio < r.finMin && inicio + config.turnoMin > r.inicioMin);
      filas += '<td data-dia="' + dia + '" data-inicio="' + inicio + '" class="' + (receso ? "recess" : "") + '">' + (receso ? "Receso" : "");
      if (clases.length) {
        const elegida = estado.selecciones[claveCelda(dia, inicio)];
        const clase = clases.find((a) => a.sesionId === elegida) || clases[0];
        filas += '<div class="slot-stack' + (clases.length > 1 ? " has-many" : "") + '">' +
          tarjetaSesion(clase, { inicioCelda: inicio, arrastrable: esCoordinador && h.estado === "borrador" });
        if (clases.length > 1) {
          filas += '<button type="button" class="session-count" data-elegir-dia="' + dia + '" data-elegir-inicio="' + inicio +
            '" aria-label="Ver ' + clases.length + " sesiones del " + dias[dia - 1].toLowerCase() + " a las " + hora(inicio) +
            '">' + clases.length + ' <span aria-hidden="true">+</span></button>';
        }
        filas += "</div>";
      }
      filas += "</td>";
    }
    filas += "</tr>";
  }
  $("#grilla").innerHTML = '<table class="timetable">' + cabecera + "<tbody>" + filas + "</tbody></table>";
  if (esCoordinador) {
    $("#grilla").querySelectorAll("[data-sesion]").forEach((boton) => boton.addEventListener("click", () => {
      if (!estado.ocupado && !estado.arrastre) editarSesion(Number(boton.dataset.sesion));
    }));
  }
  $("#grilla").querySelectorAll("[data-elegir-dia]").forEach((boton) => boton.addEventListener("click", () =>
    elegirSesionHora(Number(boton.dataset.elegirDia), Number(boton.dataset.elegirInicio))));
  $("#pendientes").innerHTML = h.motivosSinAsignar.length ? h.motivosSinAsignar.map((m) => {
    const curso = estado.datos.cursos.find((c) => c.id === m.cursoId);
    const profesores = m.profesoresConsiderados.map((id) => estado.datos.profesores.find((p) => p.id === id)?.nombre).join(", ");
    return '<div class="issue"><strong>' + escapar(curso?.nombre) + " · Sesión " + m.sesionId + "</strong>" +
      escapar(m.codigo ? m.codigo + " · " : "") + escapar(m.detalle) + '<div class="help">Profesores considerados: ' + escapar(profesores || "Ninguno") + "</div></div>";
  }).join("") : '<p class="help">Todas las sesiones están ubicadas.</p>';
  $("#conflictos").innerHTML = h.violaciones.map((v) => '<div class="issue"><strong>' + escapar(v.codigo) + "</strong>" + escapar(v.detalle) + " Sesiones: " + escapar(v.sesiones.join(", ")) + "</div>").join("");
  $("#puntaje").innerHTML = '<table><thead><tr><th>Regla</th><th>Costo</th></tr></thead><tbody>' +
    h.puntaje.porRegla.map((r) => "<tr><td>" + escapar(r.codigo) + "</td><td>" + r.costo + "</td></tr>").join("") + "</tbody></table>";
}

function claveCelda(dia, inicio) {
  return estado.horario.id + ":" + dia + ":" + inicio;
}

function asignacionesVisibles() {
  const profesor = estado.datos.profesores[estado.usuario];
  const especiales = new Set(estado.horario.configuracion.politicaAulas?.aulasEspeciales.map((a) => a.aulaId) ?? []);
  return estado.horario.asignaciones.filter((a) => (!profesor || a.profesorId === profesor.id) &&
    (!estado.soloEspeciales || especiales.has(a.aulaId)));
}

function sesionesEnCelda(asignaciones, dia, inicio) {
  const finCelda = inicio + estado.horario.configuracion.turnoMin;
  return asignaciones.filter((a) => {
    const sesion = estado.datos.sesiones.find((s) => s.id === a.sesionId);
    return a.dia === dia && a.inicioMin < finCelda && a.inicioMin + sesion.duracionMin > inicio;
  });
}

function tarjetaSesion(clase, { inicioCelda = clase.inicioMin, arrastrable = false, atributo = "data-sesion", seleccionada = false } = {}) {
  const sesion = estado.datos.sesiones.find((s) => s.id === clase.sesionId);
  const profesor = estado.datos.profesores.find((p) => p.id === clase.profesorId);
  const conflicto = estado.horario.violaciones.some((v) => v.sesiones.includes(clase.sesionId));
  const continua = clase.inicioMin < inicioCelda;
  const grupo = estado.horario.configuracion.organizacionDocente?.profesores.find((p) => p.profesorId === clase.profesorId);
  const fuera = GruposDocentes.contrario(estado.horario.configuracion, clase.profesorId, clase.dia, clase.inicioMin, sesion.duracionMin);
  const politica = estado.horario.configuracion.politicaAulas;
  const aula = estado.datos.aulas.find((a) => a.id === clase.aulaId);
  return '<button type="button" class="class-card' + (clase.fijada ? " fixed" : "") +
    (conflicto ? " conflict" : "") + (continua ? " continued" : "") + '" ' + atributo + '="' + clase.sesionId +
    '" draggable="' + arrastrable + '" data-inicio-celda="' + inicioCelda + '"' +
    (atributo === "data-seleccionar" ? ' aria-pressed="' + seleccionada + '"' : "") + ">" +
    (continua ? "Continúa " : "") + escapar(sesion.curso) + "<small>" + hora(clase.inicioMin) + "–" +
    hora(clase.inicioMin + sesion.duracionMin) + "</small><small>" + escapar(profesor?.nombre) +
    (clase.fijada ? " · Fijada" : "") + "</small>" + (grupo ? '<small>' + escapar(grupo.turno + " · " + grupo.dias + " · " + grupo.subgrupo) +
      (fuera ? " · Turno contrario" : "") + '</small>' : "") +
    (politica ? '<small>' + escapar(aula?.etiqueta || aula?.codigo) + '</small>' : '') + "</button>";
}

function seleccionarSesion(clase) {
  const config = estado.horario.configuracion;
  const sesion = estado.datos.sesiones.find((s) => s.id === clase.sesionId);
  for (let inicio = config.inicioDiaMin; inicio < config.finDiaMin; inicio += config.turnoMin) {
    if (clase.inicioMin < inicio + config.turnoMin && clase.inicioMin + sesion.duracionMin > inicio) {
      estado.selecciones[claveCelda(clase.dia, inicio)] = clase.sesionId;
    }
  }
  guardarMemoria();
}

function elegirSesionHora(dia, inicio) {
  if (estado.ocupado) return;
  const clases = sesionesEnCelda(asignacionesVisibles(), dia, inicio);
  const elegida = estado.selecciones[claveCelda(dia, inicio)] || clases[0]?.sesionId;
  $("#tituloSesionesHora").textContent = "Sesiones del " + dias[dia - 1].toLowerCase() + " a las " + hora(inicio);
  $("#listaSesionesHora").innerHTML = clases.map((clase) =>
    tarjetaSesion(clase, { atributo: "data-seleccionar", seleccionada: clase.sesionId === elegida })).join("");
  $("#listaSesionesHora").querySelectorAll("[data-seleccionar]").forEach((boton) => boton.addEventListener("click", () => {
    const clase = clases.find((a) => a.sesionId === Number(boton.dataset.seleccionar));
    seleccionarSesion(clase);
    $("#sesionesHora").close();
    pintarResultado();
  }));
  $("#sesionesHora").showModal();
}

function limpiarArrastre() {
  estado.arrastre = null;
  $("#grilla").querySelectorAll(".is-dragging, .drop-target, .drop-blocked").forEach((elemento) =>
    elemento.classList.remove("is-dragging", "drop-target", "drop-blocked"));
}

function destinoArrastre(evento) {
  const celda = evento.target.closest("td[data-dia]");
  if (!celda || !estado.arrastre || estado.ocupado) return null;
  const dia = Number(celda.dataset.dia);
  const inicio = Number(celda.dataset.inicio);
  const otras = estado.horario.asignaciones.filter((a) => a.sesionId !== estado.arrastre.sesionId);
  const valida = !celda.classList.contains("recess") && !sesionesEnCelda(otras, dia, inicio).length;
  return { celda, dia, inicio, valida };
}

$("#grilla").addEventListener("dragstart", (evento) => {
  const tarjeta = evento.target.closest('[data-sesion][draggable="true"]');
  if (!tarjeta || estado.ocupado || estado.usuario !== -1) {
    evento.preventDefault();
    return;
  }
  const clase = estado.horario.asignaciones.find((a) => a.sesionId === Number(tarjeta.dataset.sesion));
  estado.arrastre = { sesionId: clase.sesionId, horarioId: estado.horario.id,
    desfase: Math.max(0, Number(tarjeta.dataset.inicioCelda) - clase.inicioMin) };
  evento.dataTransfer.effectAllowed = "move";
  evento.dataTransfer.setData("text/plain", String(clase.sesionId));
  tarjeta.classList.add("is-dragging");
});

$("#grilla").addEventListener("dragover", (evento) => {
  const destino = destinoArrastre(evento);
  if (!destino) return;
  evento.preventDefault();
  evento.dataTransfer.dropEffect = destino.valida ? "move" : "none";
  destino.celda.classList.toggle("drop-target", destino.valida);
  destino.celda.classList.toggle("drop-blocked", !destino.valida);
});

$("#grilla").addEventListener("dragleave", (evento) => {
  const celda = evento.target.closest("td[data-dia]");
  if (celda && !celda.contains(evento.relatedTarget)) celda.classList.remove("drop-target", "drop-blocked");
});

$("#grilla").addEventListener("dragend", limpiarArrastre);
$("#grilla").addEventListener("drop", (evento) => {
  const destino = destinoArrastre(evento);
  const arrastre = estado.arrastre;
  if (!destino || !arrastre) return;
  evento.preventDefault();
  limpiarArrastre();
  if (!destino.valida) {
    mensaje("Suelta la sesión en una celda vacía del calendario.", true);
    return;
  }
  const clase = estado.horario.asignaciones.find((a) => a.sesionId === arrastre.sesionId);
  const nuevoInicio = destino.inicio - arrastre.desfase;
  if (clase.dia === destino.dia && clase.inicioMin === nuevoInicio) return;
  ejecutar(async () => {
    if (arrastre.horarioId !== estado.horario.id) throw new Error("El horario cambió durante el arrastre. Inténtalo otra vez.");
    const cambio = { tipo: "mover", sesionId: clase.sesionId, profesorId: clase.profesorId, aulaId: clase.aulaId,
      dia: destino.dia, inicioMin: nuevoInicio };
    const revision = await api("/horarios/" + arrastre.horarioId + "/cambios?simular=true", "POST", { cambios: [cambio] });
    if (revision.violaciones.length || revision.problemas.length) {
      estado.movimientoPendiente = { horarioId: arrastre.horarioId, cambio };
      $("#detalleArrastre").textContent = "Mover a " + dias[destino.dia - 1].toLowerCase() + " a las " + hora(nuevoInicio) + " produce estos conflictos.";
      $("#conflictosArrastre").textContent = revision.violaciones.map((v) => v.codigo + " · " + v.detalle).concat(
        revision.problemas.map((p) => p.codigo + " · " + p.detalle)).join("\n");
      $("#confirmarArrastre").showModal();
    } else await guardarMovimiento({ horarioId: arrastre.horarioId, cambio });
  });
});

async function guardarMovimiento({ horarioId, cambio }) {
  const actualizado = await api("/horarios/" + horarioId + "/cambios", "POST", { cambios: [cambio] });
  estado.horario = actualizado;
  seleccionarSesion(actualizado.asignaciones.find((a) => a.sesionId === cambio.sesionId));
  pintarResultado();
  mensaje("Sesión movida al " + dias[cambio.dia - 1].toLowerCase() + " a las " + hora(cambio.inicioMin) +
    (actualizado.violaciones.length ? ". El borrador conserva conflictos para revisar." : "."));
}

$("#cerrarSesionesHora").addEventListener("click", () => $("#sesionesHora").close());
$("#cancelarArrastre").addEventListener("click", () => $("#confirmarArrastre").close());
$("#confirmarArrastre").addEventListener("close", () => { estado.movimientoPendiente = null; });
$("#guardarArrastre").addEventListener("click", () => ejecutar(async () => {
  if (!estado.movimientoPendiente) return;
  await guardarMovimiento(estado.movimientoPendiente);
  $("#confirmarArrastre").close();
}));

function editarSesion(id) {
  estado.editando = estado.horario.asignaciones.find((a) => a.sesionId === id);
  const a = estado.editando;
  $("#editorProfesor").innerHTML = estado.datos.profesores.map((p) => '<option value="' + p.id + '">' + escapar(p.nombre) + "</option>").join("");
  $("#editorAula").innerHTML = estado.datos.aulas.map((aula) => '<option value="' + aula.id + '">' + escapar(aula.etiqueta) + "</option>").join("");
  $("#editorDia").innerHTML = estado.horario.configuracion.diasActivos.map((d) => '<option value="' + d + '">' + dias[d - 1] + "</option>").join("");
  $("#editorProfesor").value = a.profesorId;
  $("#editorAula").value = a.aulaId;
  $("#editorDia").value = a.dia;
  $("#editorHora").value = hora(a.inicioMin);
  $("#editorFijada").checked = a.fijada;
  $("#revision").textContent = "";
  $("#editar").showModal();
}

async function cambiarSesion(simular) {
  if (!$("#formEditar").reportValidity()) return;
  const [h, m] = $("#editorHora").value.split(":").map(Number);
  const cambio = { tipo: "mover", sesionId: estado.editando.sesionId, profesorId: Number($("#editorProfesor").value),
    aulaId: Number($("#editorAula").value), dia: Number($("#editorDia").value), inicioMin: h * 60 + m };
  const resultado = await api("/horarios/" + estado.horario.id + "/cambios" + (simular ? "?simular=true" : ""), "POST", {
    cambios: [cambio, { tipo: "fijar", sesionId: cambio.sesionId, fijada: $("#editorFijada").checked }],
  });
  if (simular) $("#revision").textContent = resultado.violaciones.length ? resultado.violaciones.map((v) => v.codigo + " · " + v.detalle).join("\n") : "Sin conflictos. Costo blando: " + resultado.puntaje.total;
  else { estado.horario = resultado; $("#editar").close(); guardarMemoria(); pintarResultado(); }
}

async function cambiarUsuario() {
  if (!estado.datos) throw new Error("Carga primero un escenario.");
  estado.usuario++;
  if (estado.usuario >= estado.datos.profesores.length) estado.usuario = -1;
  const profesor = estado.datos.profesores[estado.usuario];
  $("#usuario").textContent = profesor ? profesor.nombre + " · Profesor" : "Coordinador";
  $("#preparacion").hidden = !!profesor;
  $("#generacion").hidden = !!profesor;
  $("#docente").hidden = !profesor;
  if (profesor) {
    $("#nombreDocente").textContent = "Disponibilidad de " + profesor.nombre.split(" ")[0];
    const detalle = await api("/profesores/" + profesor.id + "?periodoId=" + estado.datos.periodoId, "GET", undefined, profesor.id);
    const franjas = detalle.disponibilidad ?? detalle.propuestas.find((p) => p.estado === "aprobado")?.franjas ?? [];
    $("#franjasDocente").value = JSON.stringify(franjas, null, 2);
  }
  pintarResultado();
}

$("#escenario").addEventListener("change", cambiarEjemplo);
$("#semillaEscenario").addEventListener("change", () => {
  try { cambiarEjemplo(); mensaje("Disponibilidades actualizadas. Carga el escenario para probarlas."); }
  catch (error) { mensaje(error.message, true); }
});
$("#nuevoSorteo").addEventListener("click", () => {
  $("#semillaEscenario").value = Math.floor(Math.random() * 4294967296);
  cambiarEjemplo();
  mensaje("Nuevo sorteo preparado. Carga el escenario para generar su horario.");
});
$("#cargar").addEventListener("click", () => ejecutar(cargarEscenario));
$("#generar").addEventListener("click", () => ejecutar(generar));
$("#cambiarUsuario").addEventListener("click", () => ejecutar(cambiarUsuario));
$("#recargar").addEventListener("click", () => ejecutar(() => abrirHorario(estado.horario.id)));
$("#filtrarEspeciales").addEventListener("click", () => {
  estado.soloEspeciales = !estado.soloEspeciales;
  pintarResultado();
});
$("#cerrarEditor").addEventListener("click", () => $("#editar").close());
$("#simular").addEventListener("click", () => ejecutar(() => cambiarSesion(true)));
$("#formEditar").addEventListener("submit", (event) => { event.preventDefault(); ejecutar(() => cambiarSesion(false)); });
$("#quitar").addEventListener("click", () => ejecutar(async () => {
  estado.horario = await api("/horarios/" + estado.horario.id + "/cambios", "POST", { cambios: [{ tipo: "borrar", sesionId: estado.editando.sesionId }] });
  $("#editar").close(); guardarMemoria(); pintarResultado();
}));
$("#guardarDisponibilidad").addEventListener("click", () => ejecutar(async () => {
  const profesor = estado.datos.profesores[estado.usuario];
  const franjas = JSON.parse($("#franjasDocente").value);
  if (!Array.isArray(franjas)) throw new Error("La disponibilidad debe ser una lista de franjas.");
  const resultado = await api("/profesores/" + profesor.id, "PUT", { periodoId: estado.datos.periodoId, disponibilidad: franjas }, profesor.id);
  $("#franjasDocente").value = JSON.stringify(resultado.disponibilidad, null, 2);
  mensaje("Disponibilidad guardada. Cambia al coordinador para generar un nuevo horario.");
}));

async function iniciar() {
  cambiarEjemplo();
  try {
    await api("/profesores");
    $("#conexion").textContent = "Haskell + SQLite + Prolog";
    const guardado = JSON.parse(localStorage.getItem(memoria) || "null");
    if (guardado?.datos) {
      try {
        await api("/configuracion?periodoId=" + guardado.datos.periodoId);
        estado.datos = guardado.datos;
        estado.selecciones = guardado.selecciones || {};
        estado.alternativas = guardado.alternativas || [];
        pintarDatos();
        if (guardado.horarioId) await abrirHorario(guardado.horarioId);
      } catch { localStorage.removeItem(memoria); }
    }
  } catch (error) { $("#conexion").textContent = "Servidor sin conexión"; mensaje("Inicia la versión local con iniciar-demo.ps1. " + error.message, true); }
  actualizarControles();
}
iniciar();
