/* Borradores locales de propuesta (uno por docente) sobre cualquier KeyValueStorage. */
(function (NS) {
  class DraftRepository {
    constructor(storage) { this.storage = storage; }
    get(profId) { return NS.jsonStorage.read(this.storage, NS.config.LOCAL_KEYS.profDraft(profId)); }
    save(profId, draft) { NS.jsonStorage.write(this.storage, NS.config.LOCAL_KEYS.profDraft(profId), draft); }
    drop(profId) { this.storage.remove(NS.config.LOCAL_KEYS.profDraft(profId)); }
  }
  NS.DraftRepository = DraftRepository;
})(window.HorarioUTP);
