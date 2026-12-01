/*
 * Rol activo (demostración) y aplicación de permisos en la interfaz.
 *  - Marca <body> con  data-role  y clases  no-<permiso>  para que el CSS oculte o bloquee
 *    los elementos con  data-requires="permiso"  o  data-locks="permiso".
 *  - `guard()` es la segunda barrera: los controladores la llaman antes de cambiar datos.
 */
(function (NS) {
  const { Roles } = NS;
  const cssName = (perm) => "no-" + perm.replace(/\./g, "-");

  class AccessControl {
    /** @param storage KeyValueStorage  @param key clave donde se recuerda el rol  @param notifier { notify(msg) } */
    constructor({ storage, key, notifier, root = document.body }) {
      Object.assign(this, { storage, key, notifier, root });
      this.listeners = new Set();
    }

    get role() {
      const saved = Roles.byId(this.storage.get(this.key));
      return saved && saved.portal === "administracion.html" ? saved : Roles.byId(Roles.DEFAULT);
    }

    can(permission) {
      return Roles.can(this.role.id, permission);
    }

    setRole(roleId) {
      if (!Roles.byId(roleId)) return;
      this.storage.set(this.key, roleId);
      this.apply();
      this.listeners.forEach((fn) => fn(this.role));
    }

    apply() {
      this.root.dataset.role = this.role.id;
      for (const p of Roles.PERMISSIONS) this.root.classList.toggle(cssName(p.id), !this.can(p.id));
    }

    onChange(fn) {
      this.listeners.add(fn);
    }

    /** Devuelve true si el rol puede; si no, explica en lenguaje simple quién sí puede. */
    guard(permission) {
      if (this.can(permission)) return true;
      const holders = Roles.holdersOf(permission).map((r) => r.short).join(" o ");
      this.notifier?.notify(
        `🔒 Tu rol (${this.role.short}) no permite esta acción.` + (holders ? ` Según el MOF la realiza: ${holders}.` : ""),
      );
      return false;
    }
  }
  AccessControl.cssName = cssName;
  NS.AccessControl = AccessControl;
})(window.HorarioUTP);
