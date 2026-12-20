import { openPDF, raster } from "./read";

// Reserve the A4 layout without allocating a bitmap for every sheet. The
// generated file stays intact. Only this viewer owns this PDF.js document.
export function mountPages(host, bytes, zoom = false, onReady = () => {}) {
  const ready = () => {
    onReady();
    onReady = () => {};
  };
  let doc,
    observer,
    disposed = false,
    painting = false;
  const wanted = new Set(),
    rows = new Map();
  const valid = () => !disposed && host.isConnected;
  const destroy = () => {
    if (disposed) return;
    disposed = true;
    ready();
    observer?.disconnect();
    wanted.clear();
    for (const row of rows.values()) release(row);
    rows.clear();
    if (!painting) doc?.destroy().catch(() => {});
  };
  function release(row) {
    const canvas = row.slot.firstElementChild;
    if (!canvas) return;
    canvas.remove();
    canvas.width = canvas.height = 0;
    if (disposed) return;
    doc
      ?.getPage(row.number)
      .then((page) => page.cleanup())
      .catch(() => {});
  }
  async function paint() {
    if (painting) return;
    painting = true;
    try {
      while (valid()) {
        const row = [...wanted].find((x) => !x.slot.firstChild);
        if (!row) break;
        const canvas = await raster(doc, row.number, 1.6);
        if (valid() && wanted.has(row)) {
          row.slot.append(canvas);
          ready();
        } else canvas.width = canvas.height = 0;
      }
    } catch {
      fail();
    } finally {
      painting = false;
      if (disposed) doc?.destroy().catch(() => {});
    }
  }
  function fail() {
    if (valid())
      host.textContent = "Não consegui abrir a prévia. Tente novamente.";
    destroy();
  }
  async function start() {
    doc = await openPDF(bytes.slice());
    if (!valid()) return doc.destroy();
    if (doc.numPages === 1) {
      try {
        painting = true;
        const canvas = await raster(doc, 1, 1.6);
        if (valid()) {
          host.replaceChildren(canvas);
          ready();
        } else canvas.width = canvas.height = 0;
      } finally {
        painting = false;
        const current = doc;
        doc = null;
        await current.destroy();
      }
      return;
    }
    const list = document.createDocumentFragment();
    for (let n = 1; n <= doc.numPages; n++) {
      const slot = document.createElement("div");
      slot.className = "pageSlot";
      slot.setAttribute("role", "img");
      slot.setAttribute("aria-label", "Página " + n + " de " + doc.numPages);
      slot.dataset.page = String(n);
      rows.set(slot, { number: n, slot });
      list.append(slot);
    }
    host.replaceChildren(list);
    observer = new IntersectionObserver(
      (entries) => {
        if (!valid()) return;
        for (const entry of entries) {
          const row = rows.get(entry.target);
          if (entry.isIntersecting) wanted.add(row);
          else {
            wanted.delete(row);
            release(row);
          }
        }
        paint();
      },
      { root: host, rootMargin: zoom ? "220px 0px" : "90px 0px" },
    );
    for (const slot of rows.keys()) observer.observe(slot);
  }
  start().catch(fail);
  return destroy;
}
