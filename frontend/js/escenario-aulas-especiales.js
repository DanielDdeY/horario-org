"use strict";

const EscenarioAulasEspeciales = (() => {
  function crear(base) {
    const datos = JSON.parse(JSON.stringify(base));
    const cantidadBase = datos.cursos.length;
    if (cantidadBase !== 147 || datos.profesores.length !== 119) throw new Error("La base debe tener 147 cursos y 119 profesores.");
    datos.cursos.push(...datos.cursos.map((c) => ({ ...JSON.parse(JSON.stringify(c)), codigo: c.codigo + "-D",
      nombre: c.nombre + " · Segunda oferta" })));
    datos.profesores.forEach((p) => { p.cursos.push(...p.cursos.map((i) => i + cantidadBase)); });
    datos.aulas = datos.aulas.slice(0, 8);
    datos.aulas.push(
      { codigo: "COMP-A", capacidad: 30, edificio: "C", piso: 1, tipo: "computo" },
      { codigo: "COMP-B", capacidad: 30, edificio: "C", piso: 2, tipo: "computo" });
    const cantidadEspeciales = Math.round(datos.cursos.length * 0.1);
    const especiales = Array.from({ length: cantidadEspeciales }, (_, i) => Math.floor(i * datos.cursos.length / cantidadEspeciales));
    const aulasEspeciales = [6, 7, 8, 9].map((aulaIndice) => ({ aulaIndice, permisos: [] }));
    const designaciones = [];
    datos.cursos.forEach((c) => c.sesiones.forEach((s) => { s.tipoAula = "teoria"; }));
    especiales.forEach((cursoIndice, i) => {
      const tipo = i % 2 === 0 ? "laboratorio" : "computo";
      const aptos = datos.profesores.flatMap((p, profesorIndice) => p.cursos.includes(cursoIndice) ? [profesorIndice] : []);
      aptos.sort((a, b) => datos.profesores[a].cursos.length - datos.profesores[b].cursos.length || a - b);
      const profesorIndice = aptos[0];
      const salas = tipo === "laboratorio" ? [6, 7] : [8, 9];
      datos.cursos[cursoIndice].sesiones.forEach((s) => { s.tipoAula = tipo; });
      for (const aulaIndice of salas) aulasEspeciales.find((a) => a.aulaIndice === aulaIndice).permisos.push({ cursoIndice, profesorIndice });
      designaciones.push({ cursoIndice, profesorIndice, aulasIndices: salas, tipo });
    });
    datos.reglasAulas = { aulasDisponiblesIndices: datos.aulas.map((_, i) => i), cursosEspecialesIndices: especiales, aulasEspeciales };
    datos.reutilizarCatalogo = true;
    datos.ampliarCatalogo = true;
    datos.cursosBase = cantidadBase;
    datos.prueba = { ...datos.prueba, nombre: "294 cursos con aulas especiales", tipo: "especiales", conflictos: [],
      cursosEspeciales: cantidadEspeciales, designaciones };
    return datos;
  }
  return { crear };
})();

if (typeof module !== "undefined") module.exports = EscenarioAulasEspeciales;
