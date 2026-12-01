/* Ficha del docente (barra lateral), menú de perfil, selector "ver como" y notificaciones. */
(function (NS) {
  const { esc, hours, date, initials } = NS.Format;
  const { Components, Slots } = NS;

  class ProfileView {
    constructor({ model, sheetEl, avatarEl, profileMenuEl, viewAsEl, notifMenuEl, notifDotEl }) {
      Object.assign(this, { model, sheetEl, avatarEl, profileMenuEl, viewAsEl, notifMenuEl, notifDotEl });
    }

    render() {
      this.renderSheet();
      this.renderViewAs();
      this.renderNotifications();
    }

    renderSheet() {
      const { model } = this;
      const me = model.me;
      const q = model.queries;
      const facultyName = q.facultyName(me.facultyId);
      this.sheetEl.innerHTML = Components.profSheet({
        label: "Mi perfil",
        name: me.name,
        facultyName,
        facultyColor: q.facultyColor(me.facultyId),
        meta: `${me.dept} · ${me.code}${me.email ? " · " + me.email : ""}`,
        stats: [
          { value: me.available_hours || 0, label: "Aprobadas" },
          { value: me.assigned_hours || 0, label: "Requeridas" },
          { value: Slots.hours(model.picked.size), label: "Propuestas" },
        ],
        meter: Components.loadMeter({
          done: model.scheduledHours, required: me.assigned_hours || 0, suffix: " programadas",
          title: "Horas programadas por coordinación frente a tu carga requerida",
        }),
      });
      this.avatarEl.textContent = initials(me.name);
      this.profileMenuEl.innerHTML = `
        <h4>${esc(me.name)}</h4>
        <p><strong>Facultad:</strong> ${esc(facultyName)}</p>
        <p><strong>Área:</strong> ${esc(me.dept)}</p>
        <p><strong>Código:</strong> ${esc(me.code)}</p>
        <button type="button" class="exit" id="logout">Cerrar sesión</button>`;
    }

    renderViewAs() {
      const { model } = this;
      this.viewAsEl.innerHTML = model.queries.faculties
        .map((f) => {
          const items = model.queries.professorsOfFaculty(f.id);
          return items.length
            ? `<optgroup label="${esc(f.name)}">${items.map((p) => `<option value="${esc(p.id)}"${p.id === model.me.id ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</optgroup>`
            : "";
        })
        .join("");
    }

    renderNotifications() {
      const mine = this.model.proposals
        .ofProfessor(this.model.me.id)
        .sort((a, b) => (b.decidedAt || b.submitted).localeCompare(a.decidedAt || a.submitted));
      const label = NS.PortalTabs.STATUS;
      this.notifMenuEl.innerHTML =
        `<h4>Mis notificaciones</h4>` +
        (mine.length
          ? mine.slice(0, 4).map((p) => `<p><strong>${label[p.status][0]}:</strong> propuesta del ${date(p.submitted)}${p.decisionNote ? ` — ${esc(p.decisionNote)}` : ""}</p>`).join("")
          : "<p>No tienes notificaciones.</p>");
      this.notifDotEl.hidden = !mine.some((p) => p.status !== "pendiente");
    }
  }
  NS.ProfileView = ProfileView;
})(window.HorarioUTP);
