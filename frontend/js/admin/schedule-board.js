/*
 * Dibuja el horario: cuadrícula semanal o, si se elige un día, la lista de sesiones del día.
 * Solo presenta; no modifica datos ni escucha eventos (de eso se encargan los controladores).
 */
(function (NS) {
  const { DAYS, DAY_LONG } = NS.config;
  const { Slots, groupSessions } = NS;
  const { esc } = NS.Format;

  class ScheduleBoard {
    constructor({ table, dailyEl, queries, schedule }) {
      this.table = table;
      this.body = table.tBodies[0];
      this.dailyEl = dailyEl;
      this.queries = queries;
      this.schedule = schedule;
      this.cells = new Map();
      this.expanded = new Set();
      this.lastDay = null;
      this.buildGrid();
    }

    /** Estructura fija de la semana: se crea una vez y luego solo se actualiza el contenido. */
    buildGrid() {
      this.body.innerHTML = Slots.TIMES.map(
        (time) =>
          `<tr><th scope="row" class="cell-time"><span>${Slots.start(time)}</span><i> – </i><span>${Slots.end(time)}</span></th>` +
          DAYS.map((day) => `<td class="slot-cell" data-drop-slot="${Slots.key(day, time)}"></td>`).join("") +
          "</tr>",
      ).join("");
      this.body.querySelectorAll("td").forEach((td) => this.cells.set(td.dataset.dropSlot, td));
    }

    /**
     * @param view { professor, professorFilter, day }
     * `professor` marca qué franjas se ven disponibles; `professorFilter` atenúa las clases de otros docentes.
     */
    render(view) {
      const daily = view.day !== "todos";
      this.table.hidden = daily;
      this.dailyEl.hidden = !daily;
      if (daily) this.renderDay(view);
      else this.renderWeek(view);
    }

    slotModel(slotKey, { professor, professorFilter }) {
      const assignment = this.schedule.entryAt(slotKey);
      return {
        slotKey,
        time: Slots.split(slotKey)[1],
        assignment,
        available: this.schedule.isAvailable(professor, slotKey),
        dimmed: !!assignment && professorFilter !== "todos" && assignment.profId !== professorFilter,
      };
    }

    renderWeek(view) {
      for (const [slotKey, td] of this.cells) {
        const model = this.slotModel(slotKey, view);
        td.className = this.cellClass(model);
        td.title = this.cellTitle(model, view.professor);
        td.innerHTML = model.assignment ? this.cardHtml(model) : "";
      }
    }

    renderDay(view) {
      if (view.day !== this.lastDay) this.expanded.clear();
      this.lastDay = view.day;
      const models = Slots.TIMES.map((t) => this.slotModel(Slots.key(view.day, t), view));
      const groups = groupSessions(models);
      this.dailyEl.innerHTML =
        `<h3 class="day-title">${esc(DAY_LONG[view.day])}</h3>` + groups.map((g) => this.sessionHtml(g, view)).join("");
      this.dailyEl.querySelectorAll("details.session").forEach((d) =>
        d.addEventListener("toggle", () => {
          if (!d.isConnected) return;
          if (d.open) this.expanded.add(d.dataset.session);
          else this.expanded.delete(d.dataset.session);
        }),
      );
    }

    cellClass({ assignment, available, dimmed }) {
      return ["slot-cell", available ? "is-free" : "is-closed", assignment && "has-class", dimmed && "is-dimmed"]
        .filter(Boolean)
        .join(" ");
    }

    cellTitle({ slotKey, available }, professor) {
      const [day, time] = Slots.split(slotKey);
      const when = `${DAY_LONG[day]} ${Slots.format(time)}`;
      if (!professor) return when;
      return available
        ? `${when} · ${professor.name} está disponible`
        : `${when} · ${professor.name} no declaró disponibilidad`;
    }

    cardHtml({ slotKey, assignment: a }) {
      const lab = a.roomType === "Laboratorio";
      return `<div class="class-card${a.isConflict ? " is-conflict" : ""}" draggable="true" style="--course:${esc(a.color)}"
          data-drag-source="table" data-from-slot="${slotKey}" data-prof-id="${esc(a.profId)}" data-course-code="${esc(a.courseCode)}">
        <div class="class-card-top">
          <span class="class-code">${esc(a.courseCode)}</span>
          ${a.isConflict
            ? '<span class="flag flag-conflict" title="Asignado fuera de la disponibilidad del docente">Fuera de horario</span>'
            : ""}
          <button type="button" class="class-remove" data-remove-slot="${slotKey}" aria-label="Quitar ${esc(a.courseCode)} de este horario" title="Quitar de este horario">×</button>
        </div>
        <div class="class-name" title="${esc(a.courseName)}">${esc(a.courseName)}</div>
        <div class="class-prof" title="${esc(a.profName)}">${esc(a.profName)}</div>
        <div class="class-room"><span class="room-pill ${lab ? "is-lab" : "is-aula"}">${esc(a.roomType.slice(0, 3))}: ${esc(a.roomName)}</span></div>
      </div>`;
    }

    sessionHtml({ assignment, available, items }, view) {
      const first = items[0];
      const range = `${Slots.start(first.time)} – ${Slots.end(items.at(-1).time)}`;
      const minutes = `${items.length * NS.config.SLOT_MINUTES} min`;
      const state = assignment ? "is-booked" : available ? "is-free" : "is-closed";
      const secondary = assignment && first.dimmed ? " is-secondary" : "";
      const title = assignment ? assignment.courseName : available ? "Disponible para asignar" : "Sin disponibilidad";
      const detail = assignment
        ? [assignment.profName, assignment.roomName, minutes, assignment.isConflict ? "Fuera de horario" : ""].filter(Boolean).join(" · ")
        : minutes;
      const open = this.expanded.has(first.slotKey) ? " open" : "";
      const rows = items
        .map((m) => {
          const cls = this.cellClass(m).replace("slot-cell", "slot-row");
          return `<div class="${cls}" data-drop-slot="${m.slotKey}" title="${esc(this.cellTitle(m, view.professor))}">
            <span class="slot-row-time">${Slots.start(m.time)} – ${Slots.end(m.time)}</span>
            <div class="slot-row-body">${m.assignment ? this.cardHtml(m) : `<span class="slot-empty">${m.available ? "Soltar aquí para asignar" : "Sin disponibilidad"}</span>`}</div>
          </div>`;
        })
        .join("");
      return `<details class="session ${state}${secondary}" data-session="${first.slotKey}"${open}>
        <summary class="session-summary" data-open-on-drag>
          <span class="session-time">${range}</span>
          <span class="session-info"><strong>${esc(title)}</strong><small>${esc(detail)}</small></span>
          <span class="session-arrow" aria-hidden="true"></span>
        </summary>
        <div class="session-blocks" aria-label="Bloques de media hora de ${range}">${rows}</div>
      </details>`;
    }
  }
  NS.ScheduleBoard = ScheduleBoard;
})(window.HorarioUTP);
