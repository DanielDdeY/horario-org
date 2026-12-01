/*
 * Repositorio del estado de la aplicación.
 * Aísla el formato guardado en disco (clave `profs`, compatible con versiones
 * anteriores) del modelo en memoria (clave `professors`).
 */
(function (NS) {
  class StateRepository {
    /** @param storage KeyValueStorage  @param key string */
    constructor(storage, key) {
      this.storage = storage;
      this.key = key;
    }

    /** Devuelve el estado guardado, o null si no existe o es inválido. */
    read() {
      return this.parse(this.storage.get(this.key));
    }

    /** Convierte un JSON (p. ej. del evento `storage`) en estado; null si es inválido. */
    parse(raw) {
      let stored;
      try { stored = JSON.parse(raw); } catch { return null; }
      const valid =
        stored && Array.isArray(stored.profs) && stored.profs.length && Array.isArray(stored.catalog);
      if (!valid) return null;
      return {
        faculties: stored.faculties || [],
        catalog: stored.catalog,
        professors: stored.profs,
        proposals: stored.proposals || [],
        schedule: stored.schedule || {},
      };
    }

    write(state) {
      const { professors, ...rest } = state;
      this.storage.set(this.key, JSON.stringify({ ...rest, profs: professors }));
    }

    clear() {
      this.storage.remove(this.key);
    }
  }
  NS.StateRepository = StateRepository;
})(window.HorarioUTP);
