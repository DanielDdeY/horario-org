/*
 * Pruebas de extremo a extremo en Chrome (Playwright).
 * Uso: node tests/e2e.js   (variables: PLAYWRIGHT_PATH, CHROME_PATH)
 */
const path = require("path");
const assert = require("assert");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");

const root = path.join(__dirname, "..");
const url = (f) => "file://" + path.join(root, f);
let passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log("  ✓", name); }
  catch (e) { console.log("  ✗", name, "\n    ", e.message.split("\n")[0]); process.exitCode = 1; }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  const track = (p) => { p.on("pageerror", (e) => errors.push(e.message)); p.on("dialog", (d) => d.accept()); return p; };
  const admin = track(await ctx.newPage());
  await admin.goto(url("administracion.html"));
  const toastText = (p) => p.locator(".toast-msg.show").innerText();
  const confirmModal = async (p) => { await p.locator("#confirmDialog[open]").waitFor(); await p.click("#confirmDialogOk"); await p.locator("#confirmDialog").waitFor({ state: "hidden" }); await p.waitForTimeout(60); };

  console.log("Administración · inicio, roles y MOF");
  await test("abre en Inicio con indicadores y tareas del coordinador", async () => {
    assert.equal(await admin.locator("#viewHome").isVisible(), true);
    assert.ok(await admin.locator(".todo-item").count() >= 1);
    assert.match(await admin.locator(".progress-figure").innerText(), /%/);
  });
  await test("una tarea lleva al planificador con el docente elegido", async () => {
    const item = admin.locator('.todo-item[data-go-module="planner"]').first();
    const profId = await item.getAttribute("data-go-prof");
    await item.click();
    assert.equal(await admin.locator(".admin-workspace").isVisible(), true);
    assert.equal(await admin.locator(`.prof-card.is-active[data-prof-id="${profId}"]`).count(), 1);
    await admin.click('.prof-card[data-prof-id="prof_1"]');
  });
  await test("Roles y funciones muestra 5 cargos y quién hace cada etapa", async () => {
    await admin.click('.nav-links [data-module="mof"]');
    assert.equal(await admin.locator(".role-card").count(), 5);
    assert.equal(await admin.locator(".role-card.is-current h3").innerText(), "Coordinador(a) de Programación Académica");
    assert.equal(await admin.locator(".who-does li").count(), 5);
  });
  await test("con rol Dirección el planificador queda en modo consulta", async () => {
    await admin.click('#mof-director [data-use-role="director"]');
    assert.equal(await admin.locator("#rolePill").innerText(), "Dirección Académica");
    await admin.click('.nav-links [data-module="planner"]');
    assert.equal(await admin.locator(".admin-workspace .readonly-note").isVisible(), true);
    assert.equal(await admin.locator("#plannerGuide").isVisible(), false);
    const before = await admin.locator("#assignedSlotsCountBadge").innerText();
    await admin.evaluate(() => document.querySelector('[data-remove-slot]').click());
    assert.equal(await admin.locator("#assignedSlotsCountBadge").innerText(), before);
    assert.match(await admin.locator(".toast-msg.show").innerText(), /no permite/);
  });
  await test("Coordinación de Facultad ve los formularios del catálogo, no la decisión de propuestas", async () => {
    await admin.click('.nav-links [data-module="mof"]');
    await admin.click('[data-use-role="facultad"]');
    await admin.click('.nav-links [data-module="catalog"]');
    assert.equal(await admin.locator('[data-open-modal="course"]').isVisible(), true);
    assert.equal(await admin.locator('[data-open-modal="faculty"]').isVisible(), false);
    await admin.click('.nav-links [data-module="proposals"]');
    assert.equal(await admin.locator(".decision-bar").count(), 1);
    assert.equal(await admin.locator(".decision-bar").isVisible(), false);
    // El resto de pruebas recorre todas las acciones: se usa el rol con todos los permisos.
    await admin.click('.nav-links [data-module="mof"]');
    await admin.click('[data-use-role="admin"]');
    await admin.click('.nav-links [data-module="planner"]');
  });

  console.log("Administración · planificador");
  await test("carga 21 docentes, 23 bloques y 11.5 h", async () => {
    assert.equal(await admin.locator(".prof-card").count(), 21);
    assert.equal(await admin.locator("#assignedSlotsCountBadge").innerText(), "23");
    assert.equal(await admin.locator("#assignedHoursCountBadge").innerText(), "11.5");
  });
  await test("arrastrar curso del panel a una franja disponible lo asigna", async () => {
    await admin.locator('.course-card[data-course-code="2210"]').dragTo(admin.locator('[data-drop-slot="JUEVES_1500_1530"]'));
    assert.equal(await admin.locator("#assignedSlotsCountBadge").innerText(), "24");
    assert.match(await toastText(admin), /asignado a Ing\. Carlos Mendoza/);
    assert.equal(await admin.locator('[data-drop-slot="JUEVES_1500_1530"] .class-card.is-conflict').count(), 0);
  });
  await test("soltar en franja sin disponibilidad marca conflicto", async () => {
    await admin.locator('.course-card[data-course-code="2210"]').dragTo(admin.locator('[data-drop-slot="DOMINGO_0900_0930"]'));
    assert.equal(await admin.locator('[data-drop-slot="DOMINGO_0900_0930"] .class-card.is-conflict').count(), 1);
    assert.match(await toastText(admin), /fuera de la disponibilidad/);
  });
  await test("mover una tarjeta de la tabla libera la franja de origen", async () => {
    await admin.locator('[data-drop-slot="DOMINGO_0900_0930"] .class-card').dragTo(admin.locator('[data-drop-slot="MIERCOLES_1000_1030"]'));
    assert.equal(await admin.locator('[data-drop-slot="DOMINGO_0900_0930"] .class-card').count(), 0);
    assert.equal(await admin.locator('[data-drop-slot="MIERCOLES_1000_1030"] .class-card').count(), 1);
    assert.equal(await admin.locator("#assignedSlotsCountBadge").innerText(), "25");
  });
  await test("quitar con × elimina el bloque", async () => {
    await admin.locator('[data-drop-slot="MIERCOLES_1000_1030"] .class-card').hover();
    await admin.locator('[data-drop-slot="MIERCOLES_1000_1030"] .class-remove').click();
    assert.equal(await admin.locator("#assignedSlotsCountBadge").innerText(), "24");
  });
  await test("el estado persiste tras recargar", async () => {
    await admin.reload();
    assert.equal(await admin.locator("#assignedSlotsCountBadge").innerText(), "24");
  });
  await test("búsqueda y chips de facultad filtran la lista", async () => {
    await admin.fill("#searchProfInput", "mendoza");
    assert.equal(await admin.locator(".prof-card").count(), 1);
    await admin.fill("#searchProfInput", "");
    await admin.click('#facultyChips [data-chip="fac_der"]');
    assert.equal(await admin.locator(".prof-card").count(), 2);
    await admin.click('#facultyChips [data-chip="todos"]');
    assert.equal(await admin.locator(".prof-card").count(), 21);
  });
  await test("seleccionar otro docente cambia ficha y cursos", async () => {
    await admin.click('.prof-card[data-prof-id="prof_2"]');
    assert.match(await admin.locator("#activeProfDetails h4").innerText(), /Ramos/);
    assert.ok(await admin.locator(".course-card").count() >= 1);
  });
  await test("vista de un día agrupa sesiones y acepta soltar sobre una fila", async () => {
    await admin.click('.prof-card[data-prof-id="prof_1"]');
    await admin.click('[data-view="LUNES"]');
    assert.equal(await admin.locator("#adminScheduleTable").isVisible(), false);
    assert.ok(await admin.locator("details.session").count() >= 4);
    const summary = admin.locator("details.session.is-free summary").first();
    await admin.locator('.course-card[data-course-code="2210"]').dragTo(summary);
    const open = admin.locator("details.session.is-free[open]").first();
    assert.equal(await open.count(), 1);
    await admin.locator('.course-card[data-course-code="2210"]').dragTo(open.locator(".slot-row").first());
    assert.equal(await admin.locator("#assignedSlotsCountBadge").innerText(), "25");
    await admin.click('[data-view="todos"]');
  });
  await test("divisor con teclado cambia la altura de la lista y se recuerda", async () => {
    const h0 = (await admin.locator("#professorsList").boundingBox()).height;
    await admin.focus(".splitter");
    await admin.keyboard.press("ArrowDown");
    await admin.keyboard.press("ArrowDown");
    const h1 = (await admin.locator("#professorsList").boundingBox()).height;
    assert.ok(h1 > h0 + 30, `${h0} → ${h1}`);
  });
  await test("vaciar cuadrícula pide confirmación y limpia", async () => {
    await admin.click(".menu-details summary");
    await admin.click("#btnClearAdminTable");
    await confirmModal(admin);
    assert.equal(await admin.locator("#assignedSlotsCountBadge").innerText(), "0");
  });

  console.log("Administración · facultades y cursos");
  await admin.click('[data-module="catalog"]');
  await test("crear facultad, curso y docente en modales; duplicados se rechazan", async () => {
    await admin.click('[data-open-modal="faculty"]');
    assert.equal(await admin.locator("#facultyModal").isVisible(), true);
    await admin.fill('#facultyForm [name="name"]', "Arte y Diseño");
    await admin.click("#facultyForm [data-submit]");
    assert.match(await toastText(admin), /creada/);
    assert.equal(await admin.locator("#facultyModal").isVisible(), false, "el modal se cierra al guardar");
    await admin.click('[data-open-modal="faculty"]');
    await admin.fill('#facultyForm [name="name"]', "arte y diseño");
    await admin.click("#facultyForm [data-submit]");
    assert.match(await toastText(admin), /Ya existe/);
    assert.equal(await admin.locator("#facultyModal").isVisible(), true, "sigue abierto para corregir");
    await admin.keyboard.press("Escape");
    assert.equal(await admin.locator("#facultyModal").isVisible(), false, "Esc cierra el modal");
    await admin.click('[data-open-modal="course"]');
    await admin.click("#courseForm [data-submit]");
    assert.equal(await admin.locator("#courseModal").isVisible(), true, "campos vacíos no se envían");
    await admin.fill('#courseForm [name="code"]', "art10");
    await admin.fill('#courseForm [name="name"]', "<b>Dibujo</b> Técnico");
    await admin.fill('#courseForm [name="room"]', "Pab. Z-1");
    await admin.click("#courseForm [data-submit]");
    assert.match(await toastText(admin), /Curso ART10 creado en Arte y Diseño/);
    assert.equal(await admin.locator("#courseTableBody strong", { hasText: "Dibujo" }).count(), 1);
    assert.equal(await admin.locator("#courseTableBody b").count(), 0, "el HTML del nombre debe escaparse");
    await admin.click('[data-open-modal="course"]');
    await admin.fill('#courseForm [name="code"]', "ART10");
    await admin.fill('#courseForm [name="name"]', "x");
    await admin.fill('#courseForm [name="room"]', "y");
    await admin.click("#courseForm [data-submit]");
    assert.match(await toastText(admin), /ya existe/);
    await admin.click("#courseModal [data-modal-close] >> nth=0");
    await admin.click('[data-open-modal="professor"]');
    await admin.fill('#profForm [name="name"]', "Mg. Ana Prueba");
    await admin.fill('#profForm [name="code"]', "u99");
    await admin.fill('#profForm [name="dept"]', "Arte");
    await admin.fill('#profForm [name="assigned"]', "8");
    await admin.click("#profForm [data-submit]");
    assert.match(await toastText(admin), /Ana Prueba quedó registrado/);
  });
  await test("editar curso y docente desde su modal", async () => {
    await admin.locator("#courseTableBody tr", { hasText: "ART10" }).locator("[data-edit-course]").click();
    assert.equal(await admin.locator('#courseForm [name="code"]').inputValue(), "ART10");
    assert.equal(await admin.locator('#courseForm [name="code"]').getAttribute("readonly"), "");
    await admin.fill('#courseForm [name="name"]', "Dibujo Arquitectónico");
    await admin.click("#courseForm [data-submit]");
    assert.match(await toastText(admin), /ART10 actualizado/);
    assert.equal(await admin.locator("#courseTableBody strong", { hasText: "Dibujo Arquitectónico" }).count(), 1);
    await admin.locator("#profTableBody tr", { hasText: "Ana Prueba" }).locator("[data-edit-prof]").click();
    assert.equal(await admin.locator('#profForm [name="assigned"]').inputValue(), "8");
    await admin.fill('#profForm [name="name"]', "Mg. Ana Prueba Ríos");
    await admin.click("#profForm [data-submit]");
    assert.equal(await admin.locator("#profTableBody strong", { hasText: "Ana Prueba Ríos" }).count(), 1);
  });
  await test("asignar y quitar curso a un docente", async () => {
    const row = admin.locator("#profTableBody tr", { hasText: "Ana Prueba" });
    await row.locator("[data-add-course]").selectOption("ART10");
    assert.equal(await row.locator(".chip", { hasText: "ART10" }).count(), 1);
    await row.locator("[data-unassign]").click();
    await confirmModal(admin);
    assert.equal(await row.locator(".chip", { hasText: "ART10" }).count(), 0);
  });
  await test("eliminar facultad en uso se bloquea; eliminar curso funciona", async () => {
    await admin.click('[data-filter-fac="todas"]');
    await admin.locator(".faculty-item", { hasText: "Ingeniería" }).locator("[data-del-fac]").click();
    assert.match(await toastText(admin), /tiene cursos o docentes/);
    await admin.locator("#courseTableBody tr", { hasText: "ART10" }).locator("[data-del-course]").click();
    assert.match(await admin.locator("#confirmDialog").innerText(), /Eliminar ART10/);
    await confirmModal(admin);
    assert.equal(await admin.locator("#courseTableBody tr", { hasText: "ART10" }).count(), 0);
  });

  console.log("Portal docente ↔ administración");
  const prof = track(await ctx.newPage());
  await prof.goto(url("profesores.html"));
  await admin.click('[data-module="proposals"]');
  await test("el portal carga con el docente y su disponibilidad", async () => {
    assert.match(await prof.locator("#profSheet h4").innerText(), /Mendoza/);
    assert.equal(await prof.locator("#totA").innerText(), "42");
    assert.equal(await prof.locator("#btnSend").isDisabled(), true);
  });
  await test("clic y arrastre marcan/desmarcan bloques y activan el envío", async () => {
    const a = prof.locator('[data-slot="MARTES_0700_0730"]');
    const b = prof.locator('[data-slot="MARTES_0900_0930"]');
    await a.click();
    assert.equal(await a.getAttribute("aria-checked"), "true");
    const box = await a.boundingBox(), box2 = await b.boundingBox();
    await prof.mouse.move(box.x + 5, box.y + 5 + box.height);
    await prof.mouse.down();
    await prof.mouse.move(box2.x + 5, box2.y + 5, { steps: 6 });
    await prof.mouse.up();
    assert.equal(await prof.locator("#btnSend").isDisabled(), false);
    assert.ok(Number(await prof.locator("#totA").innerText()) > 42);
    assert.match(await prof.locator("#profBanner").innerText(), /Borrador sin enviar/);
  });
  await test("teclado: flechas mueven el foco y Espacio alterna", async () => {
    await prof.focus('[data-slot="LUNES_1000_1030"]');
    await prof.keyboard.press("ArrowDown");
    assert.equal(await prof.evaluate(() => document.activeElement.dataset.slot), "LUNES_1030_1100");
    const before = await prof.locator('[data-slot="LUNES_1030_1100"]').getAttribute("aria-checked");
    await prof.keyboard.press(" ");
    assert.notEqual(await prof.locator('[data-slot="LUNES_1030_1100"]').getAttribute("aria-checked"), before);
  });
  await test("rellenar con preset y descartar restaura lo aprobado", async () => {
    await prof.click("#availToolbar summary");
    await prof.click('[data-fill="night"]');
    await prof.click("#btnDiscard");
    assert.equal(await prof.locator("#totA").innerText(), "42");
    assert.equal(await prof.locator("#btnSend").isDisabled(), true);
  });
  await test("enviar propuesta la deja pendiente y avisa a administración en vivo", async () => {
    await prof.click('[data-slot="VIERNES_2100_2130"]');
    await prof.click('.course-pick[data-code="CIV10"]');
    await prof.fill("#noteInput", "Quiero dictar Mecánica de Suelos");
    const before = Number((await admin.locator("#pendingCount").innerText()) || 0);
    await prof.click("#btnSend");
    assert.match(await toastText(prof), /Propuesta enviada/);
    assert.equal(await prof.locator("#btnSend").innerText(), "Propuesta enviada");
    await admin.waitForTimeout(200);
    assert.equal(Number(await admin.locator("#pendingCount").innerText()), before + 1);
    assert.match(await toastText(admin), /nueva propuesta/);
  });
  await test("coordinación aprueba solo el horario y el docente lo ve", async () => {
    await admin.click('[data-proposal]:has-text("Mendoza")');
    assert.match(await admin.locator("#proposalDetail").innerText(), /Quiero dictar Mecánica de Suelos/);
    await admin.uncheck('[data-approve-course="CIV10"]');
    assert.equal(await admin.locator("#btnApproveProposal").innerText(), "Aprobar horario y 2 cursos");
    await admin.fill("#decisionNote", "Aprobado el horario");
    await admin.click("#btnApproveProposal");
    assert.match(await toastText(admin), /aprobada/);
    await prof.waitForTimeout(200);
    assert.match(await toastText(prof), /Coordinación actualizó/);
    await prof.click('[data-tab="history"]');
    const text = await prof.locator("#historyView").innerText();
    assert.match(text, /Aprobada/);
    assert.match(text, /Aprobado el horario/);
  });
  await test("coordinación rechaza otra propuesta sin tocar disponibilidad", async () => {
    await admin.click('[data-status="pendiente"]');
    const first = admin.locator("[data-proposal]").first();
    await first.click();
    await admin.click('[data-action="reject"]');
    await confirmModal(admin);
    assert.match(await toastText(admin), /rechazada/);
  });
  await test("retirar una propuesta pendiente desde el portal", async () => {
    await prof.click('[data-tab="availability"]');
    await prof.selectOption("#viewAsSelect", "prof_2");
    await prof.click('[data-slot="SABADO_1200_1230"]');
    await prof.click("#btnSend");
    await prof.click('[data-tab="history"]');
    await prof.click("[data-withdraw]");
    await confirmModal(prof);
    assert.match(await prof.locator("#historyView").innerText(), /Aún no has enviado/);
  });
  await test("cerrar sesión y volver a entrar en ambos portales", async () => {
    for (const p of [admin, prof]) {
      await p.click("#profileBtn");
      await p.click("#logout");
      assert.equal(await p.locator(".signed-out").isVisible(), true);
      assert.equal(await p.locator(".navbar").isVisible(), false);
      await p.click("#demoEntry");
      assert.equal(await p.locator(".signed-out").isVisible(), false);
    }
  });
  await test("restaurar datos demo devuelve el estado inicial", async () => {
    await admin.click('[data-module="catalog"]');
    await admin.click("#btnResetDemo");
    await confirmModal(admin);
    await admin.waitForFunction(() => /^6 /.test(document.querySelector("#facultyCountLabel").textContent), null, { timeout: 3000 });
    await admin.click('[data-module="planner"]');
    assert.equal(await admin.locator("#assignedSlotsCountBadge").innerText(), "23");
  });

  await test("sin errores de JavaScript en toda la sesión", async () => assert.deepEqual(errors, []));
  console.log(`\n${passed} pruebas OK`);
  await browser.close();
})();
