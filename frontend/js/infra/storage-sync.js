/* Escucha cambios hechos desde otra pestaña/ventana (evento `storage`) sobre una clave concreta. */
(function (NS) {
  NS.onExternalChange = function onExternalChange(key, handler) {
    window.addEventListener("storage", (event) => {
      if (event.key === key && event.newValue) handler(event.newValue);
    });
  };
})(window.HorarioUTP);
