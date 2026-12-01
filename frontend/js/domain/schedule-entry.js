/* Entrada del horario: una franja de 30 min asignada a un docente y un curso. */
(function (NS) {
  const ScheduleEntry = {
    /**
     * Se guarda desnormalizada (nombre, color, aula) para poder mostrar el horario
     * aunque el curso cambie después; `isConflict` indica que cae fuera de la
     * disponibilidad declarada del docente.
     */
    create(professor, course, slotKey) {
      return {
        profId: professor.id,
        profName: professor.name,
        courseCode: course.code,
        courseName: course.name,
        roomType: course.type,
        roomName: course.room,
        color: course.color,
        isConflict: !professor.available_slots.includes(slotKey),
      };
    },
  };
  NS.ScheduleEntry = ScheduleEntry;
})(window.HorarioUTP);
