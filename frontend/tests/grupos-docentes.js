"use strict";
const assert = require("node:assert/strict");
const grupos = require("../js/grupos-docentes.js");

for (const n of [1, 2, 3, 7, 12, 13]) {
  const reparto = grupos.repartir(Array.from({ length: n }, (_, id) => ({ id })));
  const manana = reparto.filter((p) => p.grupo.turno === "M");
  assert.equal(manana.length, Math.ceil(n / 2));
  for (const turno of ["M", "N"]) {
    const docentes = reparto.filter((p) => p.grupo.turno === turno);
    assert.equal(docentes.filter((p) => p.grupo.dias === "LMV").length, Math.ceil(docentes.length / 2));
    assert.equal(docentes.filter((p) => p.grupo.subgrupo === "P").length, Math.ceil(docentes.length / 2));
  }
}
const originales = [{ duracionMin: 120, tipoAula: "teoria" }, { duracionMin: 60, tipoAula: "laboratorio" }];
const divididas = grupos.sesionesDeUnaHora(originales);
assert.equal(divididas.length, 3);
assert.equal(divididas.reduce((n, s) => n + s.duracionMin, 0), originales.reduce((n, s) => n + s.duracionMin, 0));
assert.ok(divididas.every((s) => s.duracionMin === 60));
assert.throws(() => grupos.sesionesDeUnaHora([{ duracionMin: 90 }]));
console.log("Grupos equilibrados, sobrantes y carga horaria: correctos.");
