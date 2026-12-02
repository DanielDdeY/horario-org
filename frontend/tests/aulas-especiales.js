"use strict";
const assert = require("node:assert/strict");
const base = require("../data/prueba-119-aleatorio.json");
const datos = require("../data/prueba-294-cursos-aulas-especiales.json");
const generar = require("../js/escenario-aulas-especiales.js");
assert.deepEqual(generar.crear(base), datos);
assert.equal(datos.profesores.length, 119);
assert.deepEqual(datos.profesores.map((p) => [p.nombre, p.grupo, p.franjas]), base.profesores.map((p) => [p.nombre, p.grupo, p.franjas]));
assert.equal(datos.cursos.length, 294);
assert.equal(new Set(datos.cursos.map((c) => c.codigo)).size, 294);
assert.equal(datos.cursos.flatMap((c) => c.sesiones).length, 864);
assert.ok(datos.cursos.every((c) => c.sesiones.every((s) => s.duracionMin === 60)));
assert.equal(datos.aulas.length, 10);
assert.equal(datos.reglasAulas.cursosEspecialesIndices.length, 29);
assert.equal(datos.reglasAulas.aulasEspeciales.length, 4);
for (let i = 0; i < 147; i++) {
  assert.equal(datos.cursos[i].sesiones.length, base.cursos[i].sesiones.length);
  assert.equal(datos.cursos[i + 147].sesiones.length, base.cursos[i].sesiones.length);
}
for (const profesor of datos.profesores) {
  assert.equal(profesor.cursos.length, new Set(profesor.cursos).size);
  assert.ok(profesor.cursos.every((i) => datos.cursos[i]));
}
for (const i of datos.reglasAulas.cursosEspecialesIndices) {
  const permisos = datos.reglasAulas.aulasEspeciales.flatMap((a) => a.permisos.filter((p) => p.cursoIndice === i));
  assert.equal(permisos.length, 2);
  assert.equal(permisos[0].profesorIndice, permisos[1].profesorIndice);
  assert.ok(datos.profesores[permisos[0].profesorIndice].cursos.includes(i));
}
assert.equal(datos.prueba.designaciones.filter((d) => d.tipo === "laboratorio").length, 15);
assert.equal(datos.prueba.designaciones.filter((d) => d.tipo === "computo").length, 14);
console.log("294 cursos, 864 sesiones, 29 cursos especiales y permisos explícitos válidos.");
