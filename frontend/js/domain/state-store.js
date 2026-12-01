/*
 * Fuente única de verdad del estado. Los servicios de dominio dependen de esta
 * clase y no del almacenamiento concreto (inversión de dependencias).
 *   repository: { read(), parse(raw), write(state), clear() }
 *   seedFactory: () => estado inicial
 */
(function (NS) {
  class StateStore {
    constructor(repository, seedFactory) {
      this.repository = repository;
      this.seedFactory = seedFactory;
      this.state = null;
      this.listeners = new Set();
    }

    /** Carga el estado guardado o, si no hay, crea y guarda el de demostración. */
    load() {
      this.state = this.repository.read();
      if (!this.state) {
        this.state = this.seedFactory();
        this.repository.write(this.state);
      }
      return this.state;
    }

    /** Sustituye el estado con un JSON externo (otra pestaña). Devuelve false si no es válido. */
    replaceFromRaw(raw) {
      const next = this.repository.parse(raw);
      if (!next) return false;
      this.state = next;
      this.emit();
      return true;
    }

    /**
     * Aplica un cambio sobre la versión más reciente guardada (evita pisar lo que
     * otra pestaña acaba de escribir) y persiste el resultado.
     */
    update(mutator) {
      const latest = this.repository.read();
      if (latest) this.state = latest;
      const result = mutator(this.state);
      this.repository.write(this.state);
      this.emit();
      return result;
    }

    /** Restaura los datos de demostración. */
    reset() {
      this.repository.clear();
      this.state = this.seedFactory();
      this.repository.write(this.state);
      this.emit();
    }

    subscribe(listener) {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    }
    emit() {
      this.listeners.forEach((fn) => fn(this.state));
    }
  }
  NS.StateStore = StateStore;
})(window.HorarioUTP);
