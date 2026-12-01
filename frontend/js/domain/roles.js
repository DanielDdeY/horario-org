/*
 * Manual de Organización y Funciones (MOF) de la Unidad de Programación Académica.
 * Fuente única de cargos, funciones, permisos en el sistema y responsabilidades (RACI).
 * Solo datos y consultas puras: la interfaz decide cómo mostrarlos.
 */
(function (NS) {
  /** Acciones del sistema que dependen del cargo. */
  const PERMISSIONS = Object.freeze([
    { id: "planner.edit", short: "Programar horarios", label: "Programar clases en el horario (arrastrar, mover y quitar)" },
    { id: "planner.clear", short: "Vaciar el horario", label: "Vaciar toda la cuadrícula del ciclo" },
    { id: "proposals.decide", short: "Aprobar propuestas", label: "Aprobar o rechazar propuestas de disponibilidad docente" },
    { id: "catalog.assign", short: "Asignar cursos a docentes", label: "Asignar o retirar cursos a un docente" },
    { id: "catalog.courses", short: "Crear y editar cursos", label: "Crear, mover de facultad o eliminar cursos" },
    { id: "catalog.professors", short: "Registrar docentes", label: "Registrar docentes y cambiar su facultad" },
    { id: "catalog.faculties", short: "Gestionar facultades", label: "Crear o eliminar facultades" },
    { id: "data.reset", short: "Restaurar datos", label: "Restaurar los datos de demostración" },
    { id: "proposals.submit", short: "Enviar su disponibilidad", label: "Enviar su disponibilidad y los cursos que puede dictar" },
  ]);

  const ROLES = Object.freeze([
    {
      id: "director",
      name: "Director(a) Académico(a)",
      short: "Dirección Académica",
      initials: "DA",
      level: "Dirección",
      reportsTo: "Vicerrectorado Académico",
      supervises: "Coordinación de Programación Académica y Coordinaciones de Facultad",
      mission: "Supervisa la programación y aprueba el horario final del ciclo.",
      functions: [
        "Aprobar el cronograma de programación del ciclo y sus fechas límite.",
        "Validar la programación final antes de publicarla a estudiantes y docentes.",
        "Supervisar la cobertura de la carga docente y los conflictos de horario.",
        "Resolver los casos escalados: sobrecarga docente, docentes externos o cambios fuera de plazo.",
        "Designar a los responsables de programación en cada facultad.",
      ],
      kpis: ["Carga docente programada al 100 % al cierre", "Cero clases fuera de horario al publicar"],
      permissions: [],
      portal: "administracion.html",
    },
    {
      id: "coordinador",
      name: "Coordinador(a) de Programación Académica",
      short: "Coordinación de Programación",
      initials: "CP",
      level: "Coordinación",
      reportsTo: "Dirección Académica",
      supervises: "No tiene personal a cargo; coordina con las facultades y los docentes",
      mission: "Arma el horario del ciclo según la disponibilidad de cada docente.",
      functions: [
        "Revisar y decidir las propuestas de disponibilidad docente en un plazo máximo de 48 horas.",
        "Programar los cursos de cada docente hasta completar su carga requerida.",
        "Detectar y corregir las clases que quedan fuera de la disponibilidad del docente.",
        "Asignar o retirar cursos a docentes en acuerdo con la Coordinación de Facultad.",
        "Informar semanalmente el avance de la programación a la Dirección Académica.",
      ],
      kpis: ["Propuestas atendidas en 48 h o menos", "Docentes con carga completa"],
      permissions: ["planner.edit", "planner.clear", "proposals.decide", "catalog.assign"],
      portal: "administracion.html",
    },
    {
      id: "facultad",
      name: "Coordinador(a) de Facultad",
      short: "Coordinación de Facultad",
      initials: "CF",
      level: "Coordinación",
      reportsTo: "Dirección Académica",
      supervises: "Docentes de su facultad",
      mission: "Mantiene al día los cursos y docentes de su facultad.",
      functions: [
        "Registrar y actualizar los cursos de la facultad: código, horas semanales y ambiente.",
        "Registrar a los docentes nuevos con su área y facultad.",
        "Definir qué docente dicta cada curso según su perfil y experiencia.",
        "Verificar que ningún curso quede sin docente antes de iniciar la programación.",
        "Comunicar a los docentes el plazo para enviar su disponibilidad.",
      ],
      kpis: ["Cero cursos sin docente al iniciar la programación", "Docentes con disponibilidad enviada a tiempo"],
      permissions: ["catalog.courses", "catalog.professors", "catalog.assign"],
      portal: "administracion.html",
    },
    {
      id: "admin",
      name: "Administrador(a) del Sistema",
      short: "Administración del sistema",
      initials: "AS",
      level: "Apoyo",
      reportsTo: "Dirección de Tecnología (apoyo a la Dirección Académica)",
      supervises: "No tiene personal a cargo",
      mission: "Mantiene el sistema funcionando y los datos seguros.",
      functions: [
        "Crear y dar de baja facultades en el sistema.",
        "Gestionar los accesos y el rol de cada usuario según este MOF.",
        "Respaldar y restaurar los datos del ciclo.",
        "Atender incidencias de los usuarios y escalar fallas técnicas.",
      ],
      kpis: ["Disponibilidad del sistema durante el periodo de programación", "Incidencias resueltas en 24 h"],
      permissions: [
        "planner.edit", "planner.clear", "proposals.decide", "catalog.assign",
        "catalog.courses", "catalog.professors", "catalog.faculties", "data.reset",
      ],
      portal: "administracion.html",
    },
    {
      id: "docente",
      name: "Docente",
      short: "Docente",
      initials: "DO",
      level: "Ejecución",
      reportsTo: "Coordinación de Facultad",
      supervises: "No tiene personal a cargo",
      mission: "Envía su disponibilidad y los cursos que puede dictar.",
      functions: [
        "Registrar su disponibilidad semanal dentro del plazo fijado por la facultad.",
        "Postular a los cursos que puede dictar.",
        "Revisar su horario asignado y reportar cualquier inconsistencia.",
        "Actualizar o retirar su propuesta mientras siga pendiente.",
      ],
      kpis: ["Disponibilidad enviada dentro del plazo"],
      permissions: ["proposals.submit"],
      portal: "profesores.html",
    },
  ]);

  /** Etapas del proceso de programación y responsabilidades (R: Responsable, A: Aprueba, C: Consultado, I: Informado). */
  const PROCESS = Object.freeze([
    { id: "offer", title: "Preparar la oferta de cursos", raci: { director: "A", coordinador: "C", facultad: "R", admin: "C", docente: "I" } },
    { id: "availability", title: "Declarar disponibilidad", raci: { director: "", coordinador: "I", facultad: "A", admin: "", docente: "R" } },
    { id: "review", title: "Revisar propuestas docentes", raci: { director: "I", coordinador: "R", facultad: "C", admin: "", docente: "I" } },
    { id: "schedule", title: "Programar horarios", raci: { director: "A", coordinador: "R", facultad: "C", admin: "", docente: "I" } },
    { id: "publish", title: "Validar y publicar", raci: { director: "A", coordinador: "R", facultad: "I", admin: "C", docente: "I" } },
  ]);

  const byId = (id) => ROLES.find((r) => r.id === id) || null;

  const Roles = Object.freeze({
    DEFAULT: "coordinador",
    PERMISSIONS,
    ROLES,
    PROCESS,
    byId,
    adminRoles: () => ROLES.filter((r) => r.portal === "administracion.html"),
    can: (roleId, permission) => !!byId(roleId)?.permissions.includes(permission),
    permissionLabel: (id) => PERMISSIONS.find((p) => p.id === id)?.label || id,
    permissionShort: (id) => PERMISSIONS.find((p) => p.id === id)?.short || id,
    /** Cargos que tienen un permiso (para decir "esto lo hace…"). */
    holdersOf: (permission) => ROLES.filter((r) => r.id !== "admin" && r.permissions.includes(permission)),
    /** Cargo responsable (R) de una etapa del proceso. */
    ownerOf: (stepId) => {
      const step = PROCESS.find((s) => s.id === stepId);
      const id = step && Object.keys(step.raci).find((k) => step.raci[k] === "R");
      return byId(id);
    },
  });
  NS.Roles = Roles;
})(window.HorarioUTP);
