/* Utilidades mínimas de DOM compartidas por las vistas. */
(function (NS) {
  const Dom = {
    $: (selector, root = document) => root.querySelector(selector),
    $$: (selector, root = document) => [...root.querySelectorAll(selector)],
    /** Delegación de eventos: ejecuta handler(event, elementoCoincidente). */
    on(root, type, selector, handler) {
      root.addEventListener(type, (event) => {
        const match = event.target.closest?.(selector);
        if (match && root.contains(match)) handler(event, match);
      });
    },
    el(tag, className = "", text = "") {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text;
      return node;
    },
  };
  NS.Dom = Dom;
})(window.HorarioUTP);
