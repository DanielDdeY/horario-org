/*
 * Pestañas del portal docente. Todas cumplen el mismo contrato, así el controlador
 * las usa sin saber cuál es cuál (principio de sustitución de Liskov):
 *   id, title, subtitle, usesGrid, showsToolbar, showsSubmitBar, showsBanner,
 *   totals() → [[valor, etiqueta], [valor, etiqueta]]
 *   bannerHtml() → string      renderBody({ tbody, history }) → void
 */
(function (NS) {
  const { Slots, Format, config } = NS;
  const { esc, hours, date, number, plural } = Format;
  const { DAYS } = config;

  const STATUS = {
    pendiente: ["En revisión", "warn"],
    aprobada: ["Aprobada", "ok"],
    rechazada: ["Rechazada", "bad"],
  };

  /** Base común de las pestañas con cuadrícula semanal. */
  class GridTab {
    usesGrid = true;
    showsToolbar = false;
    showsSubmitBar = false;
    showsBanner = true;
    editable = false;
    constructor(model) { this.model = model; }

    renderBody({ tbody }) {
      tbody.innerHTML = Slots.TIMES.map(
        (t) =>
          `<tr><th scope="row" class="cell-time"><span>${Slots.start(t)}</span><i> – </i><span>${Slots.end(t)}</span></th>` +
          DAYS.map((d) => `<td data-slot="${Slots.key(d, t)}"${this.editable ? ' tabindex="0" role="checkbox"' : ""}></td>`).join("") +
          "</tr>",
      ).join("");
      tbody.querySelectorAll("td[data-slot]").forEach((td) => this.paintCell(td));
    }

    classCardHtml(entry) {
      return `<div class="class-card" style="--course:${esc(entry.color)}">
        <div class="class-card-top"><span class="class-code">${esc(entry.courseCode)}</span>${
          entry.isConflict ? '<span class="flag flag-conflict" title="Fuera de tu disponibilidad">Fuera de horario</span>' : ""
        }</div>
        <div class="class-name" title="${esc(entry.courseName)}">${esc(entry.courseName)}</div>
        <div class="class-room"><span class="room-pill ${entry.roomType === "Laboratorio" ? "is-lab" : "is-aula"}">${esc(entry.roomType.slice(0, 3))}: ${esc(entry.roomName)}</span></div>
      </div>`;
    }
  }

  class AvailabilityTab extends GridTab {
    id = "availability";
    title = "Mi disponibilidad";
    subtitle = "Marca los bloques en los que puedes dictar y elige a la izquierda los cursos a los que postulas. Luego envía tu propuesta a coordinación.";
    editable = true;
    showsToolbar = true;
    showsSubmitBar = true;

    totals() {
      const m = this.model;
      return [[number(Slots.hours(m.picked.size)), "Horas propuestas"], [m.chosen.size, "Cursos elegidos"]];
    }

    paintCell(cell) {
      const m = this.model;
      const key = cell.dataset.slot;
      const picked = m.picked.has(key), approved = m.approved.has(key);
      const state = picked ? (approved ? "is-free" : "is-free is-new") : approved ? "is-closed is-drop" : "is-closed";
      cell.className = `slot-cell pick-cell ${state}`;
      cell.setAttribute("aria-checked", String(picked));
      const entry = m.classAt(key);
      const [day, time] = Slots.split(key);
      const note = picked !== approved ? (picked ? " (nuevo)" : " (se retira)") : "";
      cell.title = `${config.DAY_SHORT[day]} ${Slots.format(time)} · ${picked ? "Disponible" : "No disponible"}${note}${entry ? ` · Clase: ${entry.courseCode} ${entry.courseName}` : ""}`;
      cell.setAttribute("aria-label", cell.title);
      cell.innerHTML = entry
        ? `<span class="class-chip${picked ? "" : " is-off"}" style="--course:${esc(entry.color)}">${esc(entry.courseCode)}</span>`
        : `<span class="slot-mark">${picked ? (approved ? "✓" : "Nuevo") : approved ? "Se retira" : ""}</span>`;
    }

    bannerHtml() {
      const m = this.model;
      const { added, removed, lostClasses, shortHours } = m.diff();
      const pending = m.pending;
      const status = pending
        ? `<span class="pill warn">Enviada el ${date(pending.submitted)} · en revisión</span>${m.isDraft ? `<span class="pill info">Cambios sin enviar</span>` : ""}`
        : m.isDraft
          ? `<span class="pill info">Borrador sin enviar</span>`
          : `<span class="pill ok">Coincide con tu horario aprobado</span>`;
      return `<div class="banner-row">${status}
        <span>+${hours(added)} nuevas · −${hours(removed)} retiradas</span>
        ${shortHours > 0 ? `<span class="pill warn">Te faltan ${hours(shortHours)} para tu carga de ${hours(m.me.assigned_hours)}</span>` : ""}
        ${lostClasses ? `<span class="pill bad">${lostClasses} ${plural(lostClasses, "clase asignada queda", "clases asignadas quedan")} fuera</span>` : ""}</div>`;
    }
  }

  class ScheduleTab extends GridTab {
    id = "schedule";
    title = "Mi horario";
    subtitle = "Clases que coordinación te asignó para el ciclo. Las celdas blancas son tu disponibilidad aprobada.";

    totals() {
      const m = this.model;
      return [[number(m.scheduledHours), "Horas programadas"], [m.schedule.distinctCoursesOf(m.me.id), "Cursos asignados"]];
    }

    paintCell(cell) {
      const m = this.model;
      const key = cell.dataset.slot;
      const entry = m.classAt(key);
      const approved = m.approved.has(key);
      cell.className = `slot-cell ${approved ? "is-free" : "is-closed"}${entry ? " has-class" : ""}`;
      cell.innerHTML = entry ? this.classCardHtml(entry) : "";
    }

    bannerHtml() {
      const m = this.model;
      const conflicts = m.schedule.conflictCountOf(m.me.id);
      return `<div class="banner-row"><span>Horario asignado a <strong>${esc(m.me.name)}</strong></span>${
        conflicts ? `<span class="pill bad">${conflicts} bloques fuera de tu disponibilidad</span>` : `<span class="pill ok">Sin conflictos</span>`
      }</div>`;
    }
  }

  class HistoryTab {
    id = "history";
    title = "Mis propuestas";
    subtitle = "Estado de las propuestas que enviaste y la respuesta de coordinación.";
    usesGrid = false;
    showsToolbar = false;
    showsSubmitBar = false;
    showsBanner = false;
    constructor(model) { this.model = model; }

    totals() {
      const mine = this.model.proposals.ofProfessor(this.model.me.id);
      return [[mine.length, "Propuestas enviadas"], [mine.filter((p) => p.status === "pendiente").length, "En revisión"]];
    }
    bannerHtml() { return ""; }

    renderBody({ history }) {
      const m = this.model;
      const mine = m.proposals.ofProfessor(m.me.id);
      history.innerHTML = mine.length
        ? mine.map((p) => this.itemHtml(p)).join("")
        : `<div class="empty-note">Aún no has enviado propuestas. Marca tu disponibilidad en la pestaña <strong>Disponibilidad</strong> y envíala.</div>`;
    }

    itemHtml(p) {
      const [label, tone] = STATUS[p.status];
      const chips = p.courses
        .map((c) => {
          const course = this.model.queries.courseByCode(c.code);
          const t = c.decision === "aprobado" ? "ok" : c.decision === "rechazado" ? "bad" : "info";
          const mark = c.decision === "aprobado" ? " ✓" : c.decision === "rechazado" ? " ✕" : "";
          return `<span class="pill ${t}">${esc(c.code)} · ${esc(course?.name || "Curso eliminado")}${mark}</span>`;
        })
        .join("");
      const decided = p.status !== "pendiente";
      return `<article class="prop-item is-${p.status}">
        <header><div><strong>Propuesta del ${date(p.submitted)}</strong><div class="muted">${hours(Slots.hours(p.slots.length))} de disponibilidad · ${p.courses.length} ${plural(p.courses.length, "curso", "cursos")}</div></div><span class="pill ${tone}">${label}</span></header>
        <div class="pills">${chips}</div>
        ${p.note ? `<p class="prop-note"><b>Tu mensaje:</b> ${esc(p.note)}</p>` : ""}
        ${decided
          ? `<p class="prop-note"><b>Coordinación · ${date(p.decidedAt)}:</b> ${esc(p.decisionNote || (p.status === "aprobada" ? "Aprobada sin comentarios." : "Rechazada sin comentarios."))}</p>`
          : `<button type="button" class="btn small" data-withdraw="${esc(p.id)}">Retirar propuesta</button>`}
      </article>`;
    }
  }

  NS.PortalTabs = {
    create: (model) => [new AvailabilityTab(model), new ScheduleTab(model), new HistoryTab(model)],
    STATUS,
  };
})(window.HorarioUTP);
