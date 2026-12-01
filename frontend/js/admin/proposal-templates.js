/* HTML del módulo "Propuestas" de coordinación. Funciones puras. */
(function (NS) {
  const { esc, hours, date, plural } = NS.Format;
  const { Slots } = NS;
  const { DAYS, DAY_SHORT } = NS.config;

  const STATUS_LABEL = {
    pendiente: ["Pendiente", "warn"],
    aprobada: ["Aprobada", "ok"],
    rechazada: ["Rechazada", "bad"],
  };

  const ProposalTemplates = {
    STATUS_LABEL,

    inboxItem({ proposal, professorName, facultyName, active, partial }) {
      const [label, tone] = STATUS_LABEL[proposal.status];
      return `<button type="button" class="proposal-card${active ? " is-active" : ""}" data-proposal="${esc(proposal.id)}" aria-pressed="${active}">
        <span class="proposal-card-top"><strong>${esc(professorName)}</strong><span class="chip ${tone}">${label}${partial ? " parcial" : ""}</span></span>
        <span class="muted">${esc(facultyName)} · enviada ${date(proposal.submitted)}</span>
        <span class="muted">${proposal.courses.length} cursos · ${hours(Slots.hours(proposal.slots.length))} propuestas</span>
      </button>`;
    },

    /** Compara disponibilidad vigente y propuesta: se mantiene / nuevo / se retira. */
    availabilityGrid(proposed, current) {
      let html = `<div class="avail-grid" role="img" aria-label="Comparación de disponibilidad: actual frente a propuesta"><span></span>`;
      html += DAYS.map((d) => `<span class="avail-head">${DAY_SHORT[d]}</span>`).join("");
      Slots.TIMES.forEach((t, i) => {
        html += `<span class="avail-time">${i % 2 === 0 ? t.slice(0, 2) + ":00" : ""}</span>`;
        DAYS.forEach((d) => {
          const key = Slots.key(d, t);
          const inP = proposed.has(key), inC = current.has(key);
          const [cls, state] = inP && inC ? ["keep", "se mantiene"] : inP ? ["new", "nuevo"] : inC ? ["drop", "se retira"] : ["", "sin disponibilidad"];
          html += `<span class="avail-cell ${cls}" title="${DAY_SHORT[d]} ${Slots.format(t)}: ${state}"></span>`;
        });
      });
      return html + `</div>`;
    },

    courseRow({ pc, course, facultyName, professorFacultyId, alreadyTeaches, otherTeachers, pending }) {
      const chips = [];
      if (!course) {
        chips.push(`<span class="chip bad">Curso eliminado del catálogo</span>`);
      } else {
        chips.push(`<span class="chip info">${esc(facultyName)}</span>`);
        if (course.facultyId !== professorFacultyId) chips.push(`<span class="chip warn">Otra facultad</span>`);
        if (pending && alreadyTeaches) chips.push(`<span class="chip">Ya lo dicta</span>`);
        chips.push(`<span class="chip">${otherTeachers ? `${otherTeachers} ${plural(otherTeachers, "docente más", "docentes más")}` : "Sin otros docentes"}</span>`);
      }
      if (!pending) chips.push(pc.decision === "aprobado" ? `<span class="chip ok">Aprobado</span>` : `<span class="chip bad">No aprobado</span>`);
      return `<label class="apply-course">
        ${pending ? `<input type="checkbox" data-locks="proposals.decide" data-approve-course="${esc(pc.code)}" ${course ? "checked" : "disabled"}>` : ""}
        <span class="course-info">
          <span><span class="code-tag" style="--course:${esc(course?.color || "#64748b")}">${esc(pc.code)}</span> <strong>${esc(course?.name || "")}</strong></span>
          <span class="chips">${chips.join("")}</span>
          ${course ? `<span class="muted">${esc(course.type)} · ${esc(course.room)} · ${esc(course.hours ?? NS.config.DEFAULT_COURSE_HOURS)} h semanales</span>` : ""}
        </span>
      </label>`;
    },

    detail({ proposal, review, facultyName, coursesHtml, warnings }) {
      const { professor, pending, baseline, proposed, addedCount, removedCount, proposedHours } = review;
      const [label, tone] = STATUS_LABEL[proposal.status];
      const decided = proposal.status === "aprobada" ? "Aprobada" : "Rechazada";
      return `
      <div class="detail-head">
        <div><h3>${esc(professor.name)}</h3><p class="muted">${esc(facultyName)} · ${esc(professor.dept)} · ${esc(professor.code)}</p></div>
        <div class="detail-actions"><span class="chip ${tone}">${label}</span><button type="button" class="btn small" data-action="open-planner">Ver en el planificador</button></div>
      </div>
      <dl class="stat-row">
        <div><dt>Disponibilidad propuesta</dt><dd>${hours(proposedHours)}</dd></div>
        <div><dt>${pending ? "Disponibilidad actual" : "Disponibilidad anterior"}</dt><dd>${hours(Slots.hours(baseline.size))}</dd></div>
        <div><dt>Cambios</dt><dd>+${hours(Slots.hours(addedCount))} / −${hours(Slots.hours(removedCount))}</dd></div>
        <div><dt>Carga requerida</dt><dd>${hours(professor.assigned_hours)}</dd></div>
      </dl>
      ${proposal.note ? `<div class="note-box"><strong>Mensaje del docente · ${date(proposal.submitted)}</strong><p>${esc(proposal.note)}</p></div>` : ""}
      ${warnings.map((w) => `<div class="alert-box">${esc(w)}</div>`).join("")}
      <h4 class="section-title">Cursos a los que postula</h4>
      <div class="apply-list">${coursesHtml}</div>
      <h4 class="section-title">Horario propuesto</h4>
      <div class="legend">
        <span><i class="swatch is-keep in-legend"></i>Se mantiene</span><span><i class="swatch is-new"></i>Nuevo</span><span><i class="swatch is-drop"></i>Se retira</span>
      </div>
      ${ProposalTemplates.availabilityGrid(proposed, baseline)}
      ${
        pending
          ? `<div class="decision-bar" data-requires="proposals.decide">
          <label class="field">Comentario para el docente (opcional)<textarea id="decisionNote" maxlength="400" placeholder="Ej. Aprobado. Coordinar ambiente de laboratorio con la facultad."></textarea></label>
          <div class="decision-buttons">
            <button type="button" class="btn danger" data-action="reject">Rechazar propuesta</button>
            <button type="button" class="btn ok" data-action="approve" id="btnApproveProposal"></button>
          </div>
        </div>`
          : `<div class="note-box"><strong>${decided} el ${date(proposal.decidedAt)}</strong>${proposal.decisionNote ? `<p>${esc(proposal.decisionNote)}</p>` : ""}</div>`
      }`;
    },
  };
  NS.ProposalTemplates = ProposalTemplates;
})(window.HorarioUTP);
