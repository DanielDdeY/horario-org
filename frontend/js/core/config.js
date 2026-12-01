/* Configuración y constantes de la aplicación (sin lógica). */
(function (NS) {
  NS.config = Object.freeze({
    STATE_KEY: "horarioUTP.admin.state.v1",
    LOCAL_KEYS: Object.freeze({
      listRatio: "horarioUTP.admin.listRatio",
      adminRole: "horarioUTP.admin.role",
      profCurrent: "horarioUTP.prof.current",
      profDraft: (profId) => "horarioUTP.prof.draft." + profId,
    }),
    SESSION_KEYS: Object.freeze({
      adminModule: "horarioUTP.admin.module",
      adminSignedOut: "horarioUTP.admin.localSignedOut",
      profSignedOut: "horarioUTP.prof.localSignedOut",
    }),
    DAYS: Object.freeze(["LUNES", "MARTES", "MIERCOLES", "JUEVES", "VIERNES", "SABADO", "DOMINGO"]),
    DAY_SHORT: Object.freeze({
      LUNES: "Lun", MARTES: "Mar", MIERCOLES: "Mié", JUEVES: "Jue",
      VIERNES: "Vie", SABADO: "Sáb", DOMINGO: "Dom",
    }),
    DAY_LONG: Object.freeze({
      LUNES: "Lunes", MARTES: "Martes", MIERCOLES: "Miércoles", JUEVES: "Jueves",
      VIERNES: "Viernes", SABADO: "Sábado", DOMINGO: "Domingo",
    }),
    SLOT_MINUTES: 30,
    DAY_START_MIN: 7 * 60,
    DAY_END_MIN: 22 * 60 + 30,
    DEFAULT_COURSE_HOURS: 4,
    DEFAULT_FACULTY_COLOR: "#12804b",
    DEFAULT_FACULTY_ID: "fac_ing",
    COURSE_PALETTE: Object.freeze([
      "#4F46E5", "#0284C7", "#059669", "#D97706", "#DC2626", "#9333EA",
      "#0D9488", "#BE185D", "#65A30D", "#C2410C", "#1D4ED8", "#A21CAF",
    ]),
    TOAST_MS: 3800,
  });
})(window.HorarioUTP);
