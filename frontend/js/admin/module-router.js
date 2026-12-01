/*
 * Navegación entre módulos de administración.
 * Contrato de módulo (todos intercambiables): { id, element, activate() }.
 */
(function (NS) {
  class ModuleRouter {
    constructor({ modules, buttons, storage, key, defaultId }) {
      Object.assign(this, { buttons, storage, key, defaultId });
      this.modules = new Map(modules.map((m) => [m.id, m]));
      this.currentId = defaultId;
      this.hidden = false;
      buttons.forEach((b) => b.addEventListener("click", () => this.show(b.dataset.module)));
    }

    restore() {
      const saved = this.storage.get(this.key);
      this.show(this.modules.has(saved) ? saved : this.defaultId, { persist: false });
    }

    show(id, { persist = true } = {}) {
      if (!this.modules.has(id)) id = this.defaultId;
      this.currentId = id;
      this.applyVisibility();
      this.buttons.forEach((b) => {
        const on = b.dataset.module === id;
        b.classList.toggle("is-active", on);
        on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
      });
      this.modules.get(id).activate();
      if (persist) this.storage.set(this.key, id);
    }

    /** Oculta todos los módulos (p. ej. con la sesión cerrada). */
    setHidden(hidden) {
      this.hidden = hidden;
      this.applyVisibility();
    }

    applyVisibility() {
      for (const m of this.modules.values()) m.element.hidden = this.hidden || m.id !== this.currentId;
    }

    refreshCurrent() {
      this.modules.get(this.currentId).activate();
    }
  }
  NS.ModuleRouter = ModuleRouter;
})(window.HorarioUTP);
