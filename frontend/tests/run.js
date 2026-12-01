/* Pruebas del dominio (sin navegador). Uso: node tests/run.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ctx = { console };
ctx.window = ctx;
vm.createContext(ctx);
const load = (f) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), ctx, { filename: f });
[
  "js/core/namespace.js", "js/core/config.js", "js/core/slots.js", "js/core/format.js",
  "js/data/professors.seed.js", "js/data/catalog.seed.js",
  "js/infra/storage.js", "js/infra/state-repository.js",
  "js/domain/schedule-entry.js", "js/data/seed-state.js",
  "js/domain/state-store.js", "js/domain/catalog-queries.js", "js/domain/schedule-service.js",
  "js/domain/catalog-service.js", "js/domain/proposal-service.js",
  "js/domain/roles.js", "js/domain/cycle-insights.js",
].forEach(load);
const NS = ctx.HorarioUTP;

function build(clock = { todayISO: () => "2026-11-25" }) {
  const storage = new NS.MemoryStorage();
  const store = new NS.StateStore(new NS.StateRepository(storage, "k"), NS.createSeedState);
  store.load();
  const queries = new NS.CatalogQueries(store);
  const schedule = new NS.ScheduleService(store, queries);
  const catalog = new NS.CatalogService(store, queries, schedule);
  const proposals = new NS.ProposalService(store, queries, schedule, clock);
  return { storage, store, queries, schedule, catalog, proposals };
}

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log("  ✓", name); };

test("franjas: 31 por día y 217 por semana", () => {
  assert.equal(NS.Slots.TIMES.length, 31);
  assert.equal(NS.Slots.PER_WEEK, 217);
  assert.equal(NS.Slots.format("0700_0730"), "07:00–07:30");
  assert.deepEqual(NS.Slots.range("LUNES", "0700", "0800"), ["LUNES_0700_0730", "LUNES_0730_0800"]);
  assert.deepEqual(NS.Slots.sort(["MARTES_0700_0730", "LUNES_0730_0800", "X"]), ["LUNES_0730_0800", "MARTES_0700_0730"]);
});

test("estado semilla: 21 docentes, catálogo coherente, horario demo", () => {
  const { store, queries } = build();
  assert.equal(queries.professors.length, 21);
  assert.equal(queries.faculties.length, 6);
  assert.ok(queries.courses.length > 21);
  queries.professors.forEach((p) => {
    assert.ok(p.courseCodes.every((c) => queries.courseByCode(c)), "curso huérfano en " + p.name);
    assert.ok(!("courses" in p));
  });
  assert.equal(Object.keys(store.state.schedule).length, 23);
});

test("repositorio: persiste y recarga con el formato `profs` compatible", () => {
  const { storage } = build();
  const raw = JSON.parse(storage.get("k"));
  assert.ok(Array.isArray(raw.profs) && !raw.professors);
  const { queries } = build();
  assert.equal(queries.professors.length, 21);
});

test("asignar marca conflicto si el docente no está disponible", () => {
  const { schedule } = build();
  const r = schedule.assign({ slotKey: "DOMINGO_0700_0730", profId: "prof_1", courseCode: "1482" });
  assert.equal(r.conflict, true);
  const ok = schedule.assign({ slotKey: "LUNES_0900_0930", profId: "prof_1", courseCode: "1482" });
  assert.equal(ok.conflict, false);
});

test("mover una clase elimina la franja de origen", () => {
  const { schedule } = build();
  schedule.assign({ slotKey: "LUNES_1000_1030", profId: "prof_1", courseCode: "1482", fromSlotKey: "LUNES_0700_0730" });
  assert.equal(schedule.entryAt("LUNES_0700_0730"), null);
  assert.equal(schedule.entryAt("LUNES_1000_1030").courseCode, "1482");
});

test("eliminar curso lo quita de docentes, catálogo y horario", () => {
  const { catalog, queries, schedule } = build();
  const before = schedule.totalSlots();
  const r = catalog.removeCourse("1482");
  assert.ok(r.ok && r.removedBlocks > 0);
  assert.equal(schedule.totalSlots(), before - r.removedBlocks);
  assert.equal(queries.courseByCode("1482"), undefined);
  assert.ok(queries.professors.every((p) => !p.courseCodes.includes("1482")));
});

test("quitar curso a un docente solo retira sus bloques", () => {
  const { catalog, queries, schedule } = build();
  const r = catalog.unassignCourse("prof_1", "1482");
  assert.ok(r.removedBlocks > 0);
  assert.ok(!queries.professorById("prof_1").courseCodes.includes("1482"));
  assert.ok(schedule.entries().every(([, e]) => !(e.profId === "prof_1" && e.courseCode === "1482")));
});

test("facultades: duplicado y en uso se rechazan; vacía se elimina", () => {
  const { catalog } = build();
  assert.equal(catalog.addFaculty({ name: "ingeniería", color: "#000" }).reason, "duplicate");
  assert.equal(catalog.removeFaculty("fac_ing").reason, "in-use");
  const { faculty } = catalog.addFaculty({ name: "Arte", color: "#123456" });
  assert.ok(catalog.removeFaculty(faculty.id).ok);
});

test("cursos y docentes: códigos duplicados se rechazan, alta y asignación funcionan", () => {
  const { catalog, queries } = build();
  assert.equal(catalog.addCourse({ code: "1482", name: "x", type: "Aula", room: "a", hours: 3, facultyId: "fac_ing" }).reason, "duplicate");
  const added = catalog.addCourse({ code: "zz1", name: "Nuevo", type: "Aula", room: "A-1", hours: "5", facultyId: "fac_ing", profId: "prof_2" });
  assert.ok(added.ok && added.professor.id === "prof_2");
  assert.equal(queries.courseByCode("ZZ1").hours, 5);
  assert.ok(queries.professorById("prof_2").courseCodes.includes("ZZ1"));
  assert.equal(catalog.addProfessor({ name: "X", code: queries.professors[0].code, dept: "d", facultyId: "fac_ing" }).reason, "duplicate");
  const np = catalog.addProfessor({ name: "Nuevo Doc", code: "u1", dept: "d", facultyId: "fac_der" });
  assert.ok(np.ok && queries.professorById(np.professor.id).code === "U1");
  catalog.setProfessorFaculty(np.professor.id, "fac_med");
  assert.equal(queries.professorById(np.professor.id).facultyId, "fac_med");
  catalog.setCourseFaculty("ZZ1", "fac_neg");
  assert.equal(queries.courseByCode("ZZ1").facultyId, "fac_neg");
});

test("propuestas: aprobar aplica disponibilidad, cursos aprobados y recalcula conflictos", () => {
  const { proposals, queries, schedule } = build();
  const p = proposals.byId("prop_2"); // prof_3
  const prof = queries.professorById("prof_3");
  assert.ok(proposals.review(p).pending);
  const res = proposals.approve("prop_2", { approvedCodes: ["MED50"], note: " ok " });
  assert.equal(res.addedCourses, 1);
  assert.ok(queries.professorById("prof_3").courseCodes.includes("MED50"));
  assert.ok(!queries.professorById("prof_3").courseCodes.includes("1117N") || prof.courseCodes.includes("1117N"));
  const after = proposals.byId("prop_2");
  assert.equal(after.status, "aprobada");
  assert.equal(after.decisionNote, "ok");
  assert.equal(after.decidedAt, "2026-11-25");
  assert.deepEqual(queries.professorById("prof_3").available_slots, after.slots);
  assert.equal(schedule.conflictCountOf("prof_3"), res.conflicts);
  assert.equal(proposals.pendingCount(), 4);
});

test("propuestas: rechazar no cambia disponibilidad", () => {
  const { proposals, queries } = build();
  const before = [...queries.professorById("prof_13").available_slots];
  proposals.reject("prop_1", { note: "no" });
  assert.deepEqual(queries.professorById("prof_13").available_slots, before);
  assert.equal(proposals.byId("prop_1").status, "rechazada");
  assert.ok(proposals.byId("prop_1").courses.every((c) => c.decision === "rechazado"));
});

test("propuestas: enviar crea y reenviar actualiza la pendiente; retirar la borra", () => {
  const { proposals } = build();
  const a = proposals.submit("prof_1", { slots: ["LUNES_0800_0830", "LUNES_0700_0730"], courseCodes: ["1482"], note: " hola " });
  assert.equal(a.updated, false);
  assert.deepEqual(a.proposal.slots, ["LUNES_0700_0730", "LUNES_0800_0830"]);
  const b = proposals.submit("prof_1", { slots: ["LUNES_0700_0730"], courseCodes: [], note: "" });
  assert.equal(b.updated, true);
  assert.equal(b.proposal.id, a.proposal.id);
  proposals.withdraw(a.proposal.id);
  assert.equal(proposals.pendingOf("prof_1"), null);
});

test("bandeja: pendientes primero, luego fecha descendente", () => {
  const { proposals } = build();
  const all = proposals.inbox("todas");
  assert.equal(all.at(-1).status, "rechazada");
  assert.ok(all.slice(0, 5).every((p) => p.status === "pendiente"));
});

test("store.update no pisa cambios hechos por otra instancia (otra pestaña)", () => {
  const a = build();
  const b = new NS.StateStore(new NS.StateRepository(a.storage, "k"), NS.createSeedState);
  b.load();
  new NS.ScheduleService(b, new NS.CatalogQueries(b)).clear();
  a.catalog.addFaculty({ name: "Otra", color: "#111" });
  const fresh = new NS.StateRepository(a.storage, "k").read();
  assert.equal(Object.keys(fresh.schedule).length, 0, "el horario vaciado se perdió");
  assert.ok(fresh.faculties.some((f) => f.name === "Otra"));
});

test("restaurar datos demo", () => {
  const { store, catalog, queries } = build();
  catalog.addFaculty({ name: "Temp", color: "#111" });
  store.reset();
  assert.equal(queries.faculties.length, 6);
});


test("MOF: 5 cargos, permisos coherentes y un único responsable por etapa", () => {
  const { Roles } = NS;
  assert.equal(Roles.ROLES.length, 5);
  const known = new Set(Roles.PERMISSIONS.map((p) => p.id));
  Roles.ROLES.forEach((r) => r.permissions.forEach((p) => assert.ok(known.has(p), p)));
  assert.ok(Roles.can("coordinador", "planner.edit"));
  assert.ok(!Roles.can("director", "planner.edit"));
  assert.ok(!Roles.can("facultad", "proposals.decide"));
  assert.ok(Roles.can("facultad", "catalog.courses"));
  Roles.PROCESS.forEach((step) => {
    assert.equal(Object.values(step.raci).filter((v) => v === "R").length, 1, step.id);
    assert.ok(Roles.ownerOf(step.id));
  });
  assert.equal(Roles.ownerOf("review").id, "coordinador");
});

test("indicadores del ciclo: cobertura, pendientes y etapas", () => {
  const { queries, schedule, proposals } = build();
  const insights = new NS.CycleInsights({ queries, schedule, proposals });
  const s = insights.summary();
  assert.equal(s.professorCount, 21);
  assert.equal(s.pendingCount, proposals.pendingCount());
  assert.ok(s.coverage >= 0 && s.coverage <= 100);
  assert.equal(s.completeCount + s.incomplete.length, 21);
  assert.ok(s.incomplete.every((l, i, a) => i === 0 || a[i - 1].missing >= l.missing), "ordenado por horas faltantes");
  const steps = insights.steps(s);
  assert.equal(steps.length, 5);
  assert.equal(steps.filter((x) => x.status === "next").length, 1);
});

test("editar facultad, curso y docente (CRUD) actualiza también el horario", () => {
  const { queries, catalog, store } = build();
  assert.equal(catalog.updateFaculty("fac_der", { name: "Derecho y CC. Políticas", color: "#123456" }).ok, true);
  assert.equal(queries.facultyName("fac_der"), "Derecho y CC. Políticas");
  assert.equal(catalog.updateFaculty("fac_der", { name: "ingeniería", color: "#000000" }).reason, "duplicate");
  const [slot, entry] = Object.entries(store.state.schedule)[0];
  const r = catalog.updateCourse(entry.courseCode, { name: "Nombre Nuevo", type: "Aula", room: "Z-9", hours: "6", facultyId: "fac_neg" });
  assert.ok(r.ok);
  assert.equal(queries.courseByCode(entry.courseCode).hours, 6);
  assert.equal(store.state.schedule[slot].courseName, "Nombre Nuevo");
  assert.equal(store.state.schedule[slot].roomName, "Z-9");
  const p = catalog.updateProfessor(entry.profId, { name: "Dr. Nuevo Nombre", dept: "Área", facultyId: "fac_hum", assignedHours: "10" });
  assert.ok(p.ok);
  assert.equal(queries.professorById(entry.profId).assigned_hours, 10);
  assert.equal(store.state.schedule[slot].profName, "Dr. Nuevo Nombre");
  assert.equal(catalog.updateProfessor(entry.profId, { name: " ", dept: "x", facultyId: "fac_hum" }).reason, "empty");
});

console.log(`\n${passed} pruebas OK`);
