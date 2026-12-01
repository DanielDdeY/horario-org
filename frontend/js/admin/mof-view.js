/*
 * Módulo "Roles y funciones (MOF)", versión simple:
 * una tarjeta corta por cargo (detalle plegado) y quién hace cada etapa.
 */
(function (NS) {
  const { Dom, Roles } = NS;
  const { esc } = NS.Format;

  class MofView {
    /** @param access AccessControl  @param onUseRole (roleId) => void */
    constructor({ root, access, onUseRole }) {
      Object.assign(this, { root, access, onUseRole });
      Dom.on(root, "click", "[data-use-role]", (_, b) => this.onUseRole(b.dataset.useRole));
    }

    render() {
      const current = this.access.role.id;
      this.root.innerHTML = `
        <div class="home-head">
          <h2>Roles y funciones</h2>
          <p>Manual de Organización y Funciones (MOF): qué hace cada cargo y qué puede hacer en el sistema.</p>
        </div>
        <div class="role-grid">${Roles.ROLES.map((r) => this.cardHtml(r, current)).join("")}</div>
        <section class="who-does" aria-labelledby="whoTitle">
          <h3 id="whoTitle">¿Quién hace qué?</h3>
          <ol>${Roles.PROCESS.map((step) => {
            const owner = Roles.ownerOf(step.id);
            const mine = owner.id === current;
            return `<li${mine ? ' class="is-mine"' : ""}><span>${esc(step.title)}</span><b>${esc(owner.short)}${mine ? " (tú)" : ""}</b></li>`;
          }).join("")}</ol>
        </section>`;
    }

    cardHtml(role, current) {
      const isCurrent = role.id === current;
      const can = role.permissions.length
        ? role.permissions.slice(0, 4).map((p) => `<li>${esc(Roles.permissionShort(p))}</li>`).join("") +
          (role.permissions.length > 4 ? `<li class="more">y ${role.permissions.length - 4} más</li>` : "")
        : `<li class="read">Solo consulta</li>`;
      const action =
        role.portal !== "administracion.html"
          ? `<a class="btn small" href="${role.portal}">Abrir portal</a>`
          : isCurrent
            ? `<span class="chip ok">Tu rol</span>`
            : `<button type="button" class="btn small" data-use-role="${role.id}">Usar este rol</button>`;
      return `<article class="role-card${isCurrent ? " is-current" : ""}" id="mof-${role.id}">
        <header>
          <span class="org-initials">${role.initials}</span>
          <h3>${esc(role.name)}</h3>
        </header>
        <p class="role-mission">${esc(role.mission)}</p>
        <ul class="role-can">${can}</ul>
        <details class="role-more">
          <summary>Ver funciones</summary>
          <p class="muted">Depende de: ${esc(role.reportsTo)}</p>
          <ol>${role.functions.map((f) => `<li>${esc(f)}</li>`).join("")}</ol>
        </details>
        <footer>${action}</footer>
      </article>`;
    }
  }
  NS.MofView = MofView;
})(window.HorarioUTP);
