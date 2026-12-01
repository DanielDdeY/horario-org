/* Fragmentos de HTML reutilizados por ambos portales. Funciones puras que devuelven texto. */
(function (NS) {
  const { esc, hours, number, initials } = NS.Format;

  const Components = {
    avatar: (name) => `<div class="avatar">${esc(initials(name))}</div>`,

    /** Barra de carga: horas programadas frente a las requeridas. */
    loadMeter({ done, required, suffix = "", forProfId = "", title = "Horas programadas frente a la carga requerida" }) {
      const pct = required ? Math.min(100, Math.round((done / required) * 100)) : 0;
      const complete = required && done >= required;
      return `<div class="load-meter${complete ? " is-done" : ""}"${forProfId ? ` data-load-for="${esc(forProfId)}"` : ""} title="${esc(title)}">
        <span class="load-track" role="img" aria-label="${done} de ${required} horas programadas"><span style="width:${pct}%"></span></span>
        <span class="load-text">${number(done)}/${required} h${suffix}</span></div>`;
    },

    /** Ficha del docente: identidad, facultad y tres indicadores. */
    profSheet({ name, facultyName, facultyColor, meta, stats, meter, label }) {
      return `<article class="prof-sheet" style="--fac:${esc(facultyColor)}" aria-label="${esc(label)}">
        <div class="prof-sheet-top">
          ${Components.avatar(name)}
          <div class="prof-sheet-id"><h4>${esc(name)}</h4><span class="faculty-tag"><i></i>${esc(facultyName)}</span></div>
        </div>
        <p class="prof-sheet-meta">${esc(meta)}</p>
        <dl class="sheet-stats">${stats
          .map((s) => `<div><dt>${esc(s.label)}</dt><dd${s.attr ? " " + s.attr : ""}>${hours(s.value)}</dd></div>`)
          .join("")}</dl>
        ${meter}
      </article>`;
    },

    chip: (text, tone = "") => `<span class="chip${tone ? " " + tone : ""}">${esc(text)}</span>`,

    /** Marca un grupo de botones como seleccionado con aria-pressed. */
    setPressed(buttons, isActive) {
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(isActive(b))));
    },
  };
  NS.Components = Components;
})(window.HorarioUTP);
