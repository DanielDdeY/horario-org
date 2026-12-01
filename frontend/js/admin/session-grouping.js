/* Agrupa franjas consecutivas iguales en "sesiones" para la vista de un solo día. Función pura. */
(function (NS) {
  /**
   * @param slots Array<{ slotKey, time, assignment|null, available:boolean }> en orden cronológico
   * @returns Array<{ assignment, available, items }>
   */
  function groupSessions(slots) {
    const signatureOf = ({ assignment, available }) =>
      assignment
        ? JSON.stringify([assignment.profId, assignment.courseCode, assignment.roomName, assignment.roomType, !!assignment.isConflict])
        : String(available);

    const groups = [];
    let lastSignature = null;
    for (const slot of slots) {
      const signature = signatureOf(slot);
      if (!groups.length || signature !== lastSignature) {
        groups.push({ assignment: slot.assignment, available: slot.available, items: [] });
        lastSignature = signature;
      }
      groups.at(-1).items.push(slot);
    }
    return groups;
  }
  NS.groupSessions = groupSessions;
})(window.HorarioUTP);
