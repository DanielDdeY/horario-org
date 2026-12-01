/* Menús desplegables de la barra superior (notificaciones y perfil): uno abierto a la vez. */
(function (NS) {
  class NavMenus {
    /** @param pairs Array<[botón, panel]> */
    constructor(pairs) {
      this.pairs = pairs;
      pairs.forEach(([trigger]) =>
        trigger.addEventListener("click", () =>
          this.open(trigger.getAttribute("aria-expanded") === "true" ? null : trigger),
        ),
      );
      document.addEventListener("click", (event) => {
        if (!event.target.closest(".nav-right")) this.close();
      });
      document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        const active = this.pairs.find(([t]) => t.getAttribute("aria-expanded") === "true");
        if (active) {
          this.close();
          active[0].focus();
        }
      });
    }
    open(trigger) {
      for (const [t, panel] of this.pairs) {
        const isOpen = t === trigger;
        panel.classList.toggle("active", isOpen);
        t.setAttribute("aria-expanded", String(isOpen));
      }
    }
    close() {
      this.open(null);
    }
  }
  NS.NavMenus = NavMenus;
})(window.HorarioUTP);
