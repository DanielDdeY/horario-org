/* Divisor arrastrable (y accesible con teclado) entre la lista de docentes y el panel de cursos. */
(function (NS) {
  class SidebarSplitter {
    constructor({ sidebar, header, divider, list, storage }) {
      Object.assign(this, { sidebar, header, divider, list, storage });
      this.key = NS.config.LOCAL_KEYS.listRatio;
      const saved = parseFloat(storage.get(this.key));
      this.ratio = saved >= 0 && saved <= 1 ? saved : 0.53;
      this.pointer = null;
      this.bind();
      new ResizeObserver(() => this.resize(this.space() * this.ratio)).observe(sidebar);
    }

    space() {
      return this.sidebar.clientHeight - this.header.offsetHeight - this.divider.offsetHeight;
    }

    resize(height, persist = false) {
      const space = this.space();
      if (space <= 0) return;
      const min = Math.min(76, space / 3);
      const max = space - Math.min(100, space / 3);
      const px = Math.max(min, Math.min(max, height));
      this.sidebar.style.setProperty("--list-height", px + "px");
      this.divider.setAttribute("aria-valuenow", String(Math.round((px / space) * 100)));
      if (persist) {
        this.ratio = px / space;
        this.storage.set(this.key, String(this.ratio));
      }
    }

    bind() {
      const { divider, list } = this;
      let startY = 0, startHeight = 0;
      divider.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || this.pointer !== null) return;
        this.pointer = e.pointerId;
        startY = e.clientY;
        startHeight = list.offsetHeight;
        divider.setPointerCapture(this.pointer);
      });
      divider.addEventListener("pointermove", (e) => {
        if (this.pointer === e.pointerId) this.resize(startHeight + e.clientY - startY);
      });
      divider.addEventListener("lostpointercapture", () => {
        this.pointer = null;
        this.resize(list.offsetHeight, true);
      });
      divider.addEventListener("keydown", (e) => {
        const targets = { ArrowUp: list.offsetHeight - 24, ArrowDown: list.offsetHeight + 24, Home: 0, End: this.space() };
        if (Object.hasOwn(targets, e.key)) {
          e.preventDefault();
          this.resize(targets[e.key], true);
        }
      });
    }
  }
  NS.SidebarSplitter = SidebarSplitter;
})(window.HorarioUTP);
