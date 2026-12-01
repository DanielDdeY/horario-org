"use strict";

const EscenarioMasivo = (() => {
  const grupos = typeof module !== "undefined" ? require("./grupos-docentes.js") : GruposDocentes;
  const semillaPredeterminada = 1192026;
  const profesoresConConflicto = [12, 23, 34, 45, 56, 67, 78, 84, 97, 110];

  function crear(base, semilla = semillaPredeterminada) {
    const datos = JSON.parse(JSON.stringify(base));
    let estadoAleatorio = semilla >>> 0;
    const entero = (min, max) => {
      estadoAleatorio = (Math.imul(1664525, estadoAleatorio) + 1013904223) >>> 0;
      return min + Math.floor((estadoAleatorio / 4294967296) * (max - min + 1));
    };
    const conflictos = new Set(profesoresConConflicto);
    const nombres = ["Lucía", "Mateo", "Valeria", "Sebastián", "Camila", "Andrés", "Daniela", "Gabriel", "Mariana", "Nicolás", "Paola", "Ricardo", "Sofía", "Javier", "Andrea", "Martín", "Adriana"];
    const apellidos = ["Vargas", "Molina", "Herrera", "Paredes", "Cabrera", "Navarro", "Campos", "Aguilar", "Mendoza", "Rojas", "Salas"];
    while (datos.profesores.length < 119) {
      const i = datos.profesores.length - base.profesores.length;
      datos.profesores.push({ nombre: nombres[i % nombres.length] + " " + apellidos[Math.floor(i / nombres.length) % apellidos.length], cursos: [], franjas: [] });
    }
    if (datos.profesores.length !== 119) throw new Error("La base no puede superar los 119 profesores.");
    const cantidadM = Math.round(119 * 0.7);
    const horarios = grupos.horarios();
    const cursoNuevo = (codigo, nombre, cantidad) => {
      const indice = datos.cursos.length;
      datos.cursos.push({ codigo, nombre, matriculados: entero(15, 90), grupos: [200 + indice],
        sesiones: Array.from({ length: cantidad }, () => ({ duracionMin: 60, tipoAula: "teoria" })) });
      return indice;
    };
    const ventana = (grupo, turno) => horarios.find((h) => h.turno === turno && h.subgrupo === grupo.subgrupo);
    function franjaAleatoria(grupo, dia, duracion, turno = grupo.turno) {
      const h = ventana(grupo, turno);
      const opciones = [];
      for (let inicio = h.inicioMin; inicio + duracion <= h.finMin; inicio += 30) {
        if (!h.recesos.some((r) => inicio < r.finMin && inicio + duracion > r.inicioMin)) opciones.push(inicio);
      }
      const inicioMin = opciones[entero(0, opciones.length - 1)];
      return { dia, inicioMin, finMin: inicioMin + duracion };
    }
    const casos = [];
    datos.profesores.forEach((profesor, i) => {
      const turno = i < cantidadM ? "M" : "N";
      const posicion = turno === "M" ? i : i - cantidadM;
      const cantidad = turno === "M" ? cantidadM : 119 - cantidadM;
      const grupo = { turno, dias: posicion < Math.ceil(cantidad / 2) ? "LMV" : "MJS", subgrupo: posicion % 2 === 0 ? "P" : "S" };
      profesor.grupo = grupo;
      const dias = grupo.dias === "LMV" ? [1, 3, 5] : [2, 4, 6];
      for (let j = dias.length - 1; j > 0; j--) {
        const otro = entero(0, j);
        [dias[j], dias[otro]] = [dias[otro], dias[j]];
      }
      // Un día de dos horas y otro sin disponibilidad son casos normales de esta prueba.
      profesor.franjas = [franjaAleatoria(grupo, dias[0], 120)];
      if (!conflictos.has(i)) {
        profesor.franjas.push(franjaAleatoria(grupo, dias[1], entero(2, turno === "M" ? 5 : 4) * 60));
        if (i % 3 !== 0) profesor.franjas.push(franjaAleatoria(grupo, dias[2], entero(2, turno === "M" ? 5 : 4) * 60));
        if (i % 4 === 0) profesor.franjas.push(franjaAleatoria(grupo, dias[1], 120, turno === "M" ? "N" : "M"));
      }
      if (i >= base.profesores.length) {
        if (conflictos.has(i)) {
          const n = casos.length + 1;
          const principal = cursoNuevo("CHO" + String(n).padStart(2, "0") + "A", "Conflicto " + n + " · Curso principal", 2);
          const competidor = cursoNuevo("CHO" + String(n).padStart(2, "0") + "B", "Conflicto " + n + " · Curso que compite", 1);
          profesor.cursos = [principal, competidor];
          casos.push({ numero: n, profesorIndice: i, cursosIndices: [principal, competidor],
            horasSolicitadas: 3, horasDisponibles: 2, pendienteMinimo: 1, franja: { ...profesor.franjas[0] } });
        } else {
          profesor.cursos = [cursoNuevo("EXT" + String(i + 1).padStart(3, "0"), "Curso de prueba " + (i + 1), entero(2, 4))];
        }
      }
    });
    // Los cursos originales mantienen sus horas y pueden usar profesores alternativos aprobados.
    const alternativos = datos.profesores.flatMap((_, i) => i >= base.profesores.length && !conflictos.has(i) ? [i] : []);
    base.cursos.forEach((_, i) => {
      for (const desplazamiento of [0, 1]) {
        datos.profesores[alternativos[(i * 3 + desplazamiento) % alternativos.length]].cursos.push(i);
      }
    });
    if (datos.cursos[28]) datos.cursos[28].nombre = "Seminario de investigación";
    if (datos.cursos[29]) datos.cursos[29].nombre = "Taller de integración";
    datos.configuracion.organizacionDocente = { permitirTurnoContrario: true, horarios };
    datos.configuracion.timeoutSeg = 10;
    datos.prueba = { nombre: "119 profesores con disponibilidades aleatorias", semilla,
      cantidadM, cantidadN: 119 - cantidadM, cantidadLMV: 60, cantidadMJS: 59,
      conflictos: casos };
    return datos;
  }

  function crearAleatorio(base, semilla = 30112026) {
    if (!Number.isInteger(semilla) || semilla < 0 || semilla > 4294967295) throw new Error("Semilla fuera de rango.");
    const datos = JSON.parse(JSON.stringify(base));
    if (datos.profesores.length !== 119) throw new Error("El escenario aleatorio necesita los 119 profesores originales.");
    let estadoAleatorio = semilla >>> 0;
    const entero = (min, max) => {
      estadoAleatorio = (Math.imul(1664525, estadoAleatorio) + 1013904223) >>> 0;
      return min + Math.floor((estadoAleatorio / 4294967296) * (max - min + 1));
    };
    const horarios = datos.configuracion.organizacionDocente.horarios;
    for (const profesor of datos.profesores) {
      const dias = profesor.grupo.dias === "LMV" ? [1, 3, 5] : [2, 4, 6];
      const franjas = [];
      for (const dia of dias) {
        for (const horario of horarios.filter((h) => h.subgrupo === profesor.grupo.subgrupo)) {
          const cantidad = entero(0, 2);
          const comienzos = [];
          for (let inicio = horario.inicioMin; inicio < horario.finMin; inicio += 30) {
            if (!horario.recesos.some((r) => inicio >= r.inicioMin && inicio < r.finMin)) comienzos.push(inicio);
          }
          for (let n = 0; n < cantidad; n++) {
            const inicioMin = comienzos[entero(0, comienzos.length - 1)];
            const siguientePausa = horario.recesos.find((r) => r.inicioMin > inicioMin);
            const limite = siguientePausa ? Math.min(siguientePausa.inicioMin, horario.finMin) : horario.finMin;
            const pasos = entero(1, Math.min(8, Math.floor((limite - inicioMin) / 30)));
            franjas.push({ dia, inicioMin, finMin: inicioMin + pasos * 30 });
          }
        }
      }
      profesor.franjas = [];
      for (const franja of franjas.sort((a, b) => a.dia - b.dia || a.inicioMin - b.inicioMin)) {
        const anterior = profesor.franjas[profesor.franjas.length - 1];
        if (anterior && anterior.dia === franja.dia && anterior.finMin >= franja.inicioMin) {
          anterior.finMin = Math.max(anterior.finMin, franja.finMin);
        } else profesor.franjas.push({ ...franja });
      }
    }
    datos.reutilizarCatalogo = true;
    datos.prueba = { nombre: "119 profesores con disponibilidad totalmente aleatoria", tipo: "aleatorio", semilla,
      cantidadM: datos.profesores.filter((p) => p.grupo.turno === "M").length,
      cantidadN: datos.profesores.filter((p) => p.grupo.turno === "N").length,
      cantidadLMV: datos.profesores.filter((p) => p.grupo.dias === "LMV").length,
      cantidadMJS: datos.profesores.filter((p) => p.grupo.dias === "MJS").length,
      conflictos: [] };
    return datos;
  }

  function catalogoCompatible(entrada, catalogo) {
    return !!catalogo && catalogo.profesores?.length === entrada.profesores.length &&
      catalogo.cursos?.length === entrada.cursos.length &&
      entrada.profesores.every((p, i) => catalogo.profesores[i].nombre === p.nombre) &&
      entrada.cursos.every((c, i) => catalogo.cursos[i].etiqueta === c.codigo || catalogo.cursos[i].codigo === c.codigo ||
        (typeof catalogo.cursos[i].codigo === "string" && catalogo.cursos[i].codigo.startsWith(c.codigo + "-")));
  }

  return { crear, crearAleatorio, catalogoCompatible, semillaPredeterminada };
})();

if (typeof module !== "undefined") module.exports = EscenarioMasivo;
