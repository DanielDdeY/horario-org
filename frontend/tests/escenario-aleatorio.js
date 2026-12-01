"use strict";
const assert = require("node:assert/strict");
const anterior = require("../data/prueba-119-profesores.json");
const aleatorio = require("../data/prueba-119-aleatorio.json");
const generador = require("../js/escenario-masivo.js");
const copia = JSON.stringify(anterior);
assert.deepEqual(generador.crearAleatorio(anterior, 30112026), aleatorio);
assert.equal(JSON.stringify(anterior), copia);
assert.deepEqual(aleatorio.cursos, anterior.cursos);
assert.equal(aleatorio.profesores.length, 119);
assert.deepEqual(aleatorio.profesores.map(({ franjas, ...p }) => p), anterior.profesores.map(({ franjas, ...p }) => p));
assert.ok(aleatorio.profesores.every((p, i) => JSON.stringify(p.franjas) !== JSON.stringify(anterior.profesores[i].franjas)));
assert.deepEqual(aleatorio.prueba.conflictos, []);
assert.equal(aleatorio.reutilizarCatalogo, true);
assert.notDeepEqual(generador.crearAleatorio(anterior, 30112027).profesores, aleatorio.profesores);
assert.throws(() => generador.crearAleatorio(anterior, -1));

const ventanas = aleatorio.configuracion.organizacionDocente.horarios;
let sinDia = 0, dosHoras = 0;
for (const profesor of aleatorio.profesores) {
  const dias = profesor.grupo.dias === "LMV" ? [1, 3, 5] : [2, 4, 6];
  const minutos = dias.map((d) => profesor.franjas.filter((f) => f.dia === d).reduce((n, f) => n + f.finMin - f.inicioMin, 0));
  sinDia += minutos.includes(0);
  dosHoras += minutos.includes(120);
  for (let i = 0; i < profesor.franjas.length; i++) {
    const f = profesor.franjas[i];
    assert.ok(dias.includes(f.dia));
    assert.ok(f.finMin > f.inicioMin);
    assert.equal(f.inicioMin % 30, 0);
    assert.equal(f.finMin % 30, 0);
    const siguiente = profesor.franjas[i + 1];
    if (siguiente?.dia === f.dia) assert.ok(f.finMin < siguiente.inicioMin);
    for (let minuto = f.inicioMin; minuto < f.finMin; minuto += 30) {
      assert.ok(ventanas.some((v) => v.subgrupo === profesor.grupo.subgrupo && minuto >= v.inicioMin && minuto + 30 <= v.finMin &&
        !v.recesos.some((r) => minuto < r.finMin && minuto + 30 > r.inicioMin)));
    }
  }
}
assert.equal(sinDia, 41);
assert.equal(dosHoras, 30);

const catalogo = { profesores: anterior.profesores.map((p, i) => ({ ...p, id: i + 1000 })),
  cursos: anterior.cursos.map((c, i) => ({ ...c, id: i + 2000, codigo: c.codigo + "-periodo-anterior" })) };
assert.equal(generador.catalogoCompatible(aleatorio, catalogo), true);
assert.equal(generador.catalogoCompatible(aleatorio, { ...catalogo, profesores: catalogo.profesores.slice(1) }), false);
assert.equal(generador.catalogoCompatible(aleatorio, { ...catalogo, cursos: catalogo.cursos.map((c, i) => i ? c : { ...c, codigo: "OTRO" }) }), false);
console.log("Sorteo 30112026: mismos profesores, cursos y grupos, franjas nuevas válidas y ninguna condición de conflicto preparada.");
