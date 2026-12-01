"use strict";
const assert = require("node:assert/strict");
const datos = require("../data/prueba-119-profesores.json");
const escenario = require("../js/escenario-masivo.js");
const horarios = datos.configuracion.organizacionDocente.horarios;
const contar = (campo, valor) => datos.profesores.filter((p) => p.grupo[campo] === valor).length;

assert.equal(datos.profesores.length, 119);
assert.equal(new Set(datos.profesores.map((p) => p.nombre)).size, 119);
assert.equal(contar("turno", "M"), 83);
assert.equal(contar("turno", "N"), 36);
assert.equal(contar("dias", "LMV"), 60);
assert.equal(contar("dias", "MJS"), 59);
assert.equal(datos.cursos.length, 147);
assert.equal(new Set(datos.cursos.map((c) => c.codigo)).size, 147);
assert.equal(datos.cursos.flatMap((c) => c.sesiones).length, 432);
assert.equal(datos.cursos.slice(0, 30).flatMap((c) => c.sesiones).length, 111);
assert.ok(datos.cursos.every((c) => c.sesiones.every((s) => s.duracionMin === 60)));

let sinDisponibilidad = 0;
for (const profesor of datos.profesores) {
  const dias = profesor.grupo.dias === "LMV" ? [1, 3, 5] : [2, 4, 6];
  assert.ok(profesor.cursos.length > 0);
  assert.ok(profesor.cursos.every((i) => Number.isInteger(i) && datos.cursos[i]));
  assert.equal(profesor.cursos.length, new Set(profesor.cursos).size);
  const horasDia = dias.map((dia) => profesor.franjas.filter((f) => f.dia === dia).reduce((n, f) => n + f.finMin - f.inicioMin, 0));
  assert.ok(horasDia.includes(120), profesor.nombre + " debe tener un día de solo dos horas");
  if (horasDia.includes(0)) sinDisponibilidad++;
  for (const franja of profesor.franjas) {
    assert.ok(dias.includes(franja.dia));
    assert.ok(horarios.some((h) => h.subgrupo === profesor.grupo.subgrupo && franja.inicioMin >= h.inicioMin &&
      franja.finMin <= h.finMin && !h.recesos.some((r) => franja.inicioMin < r.finMin && franja.finMin > r.inicioMin)));
  }
}
assert.ok(sinDisponibilidad >= 40);

assert.equal(datos.prueba.conflictos.length, 10);
assert.equal(new Set(datos.prueba.conflictos.map((c) => c.profesorIndice)).size, 10);
assert.equal(datos.prueba.conflictos.filter((c) => datos.profesores[c.profesorIndice].grupo.turno === "M").length, 7);
for (const caso of datos.prueba.conflictos) {
  const profesor = datos.profesores[caso.profesorIndice];
  assert.equal(profesor.franjas.length, 1);
  assert.equal(profesor.franjas[0].finMin - profesor.franjas[0].inicioMin, 120);
  assert.equal(caso.cursosIndices.flatMap((i) => datos.cursos[i].sesiones).reduce((n, s) => n + s.duracionMin, 0), 180);
  for (const curso of caso.cursosIndices) {
    assert.deepEqual(datos.profesores.flatMap((p, i) => p.cursos.includes(curso) ? [i] : []), [caso.profesorIndice]);
  }
}
const base = { ...datos, profesores: datos.profesores.slice(0, 12), cursos: datos.cursos.slice(0, 30) };
assert.deepEqual(escenario.crear(base), datos);
assert.notDeepEqual(escenario.crear(base, datos.prueba.semilla + 1).profesores.map((p) => p.franjas), datos.profesores.map((p) => p.franjas));
console.log("119 profesores, proporciones, franjas, diez conflictos y semilla reproducible: correctos.");
console.log(sinDisponibilidad + " profesores con un día de su grupo sin disponibilidad.");
