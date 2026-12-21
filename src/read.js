import { contactLink } from "./import-links.mjs";
import { suspectEmail } from "./text.mjs";
import { scanCanvas } from "./scan";
import { columnText, pdfBoxes, ocrBoxes } from "./reading-order.mjs";
// Bundled into the offline HTML, initialized only on first use.
export async function warmReader() {
  const [reader, worker] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.mjs"),
  ]);
  globalThis.pdfjsWorker = worker;
  return reader;
}
export async function openPDF(bytes) {
  const reader = await warmReader();
  return reader.getDocument({
    data: bytes,
    isEvalSupported: false,
    useSystemFonts: true,
  }).promise;
}
export async function raster(doc, n, scale = 1.5) {
  const page = await doc.getPage(n),
    canvas = document.createElement("canvas");
  const viewport = page.getViewport({ scale });
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvasContext: canvas.getContext("2d"), viewport })
    .promise;
  return canvas;
}
export async function jpeg(file, square = false) {
  let img = new Image(),
    url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const w = square ? Math.min(img.width, img.height) : img.width,
      h = square ? w : img.height;
    const scale = Math.min(1, (square ? 640 : 1400) / Math.max(w, h)),
      c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(
      img,
      (img.width - w) / 2,
      (img.height - h) / 2,
      w,
      h,
      0,
      0,
      c.width,
      c.height,
    );
    const result = compress(c, square ? 180000 : 420000);
    c.width = c.height = 0;
    return result;
  } finally {
    img.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}
export function compress(canvas, budget = 420000) {
  let current = canvas,
    encoded;
  for (let pass = 0; pass < 4; pass++) {
    for (const quality of [0.9, 0.82, 0.74]) {
      encoded = current.toDataURL("image/jpeg", quality);
      if (encoded.length <= budget) return encoded;
    }
    const smaller = document.createElement("canvas");
    const factor = Math.min(0.87, Math.sqrt(budget / encoded.length));
    smaller.width = Math.max(1, Math.floor(current.width * factor));
    smaller.height = Math.max(1, Math.floor(current.height * factor));
    smaller
      .getContext("2d")
      .drawImage(current, 0, 0, smaller.width, smaller.height);
    current = smaller;
  }
  return encoded;
}
export async function cropPhoto(src, zoom, x, y) {
  if (!src || !(zoom > 1)) return src;
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = Math.min(640, img.width, img.height);
  const w = Math.min(img.width, img.height) / zoom;
  c.getContext("2d").drawImage(
    img,
    ((img.width - w) * x) / 100,
    ((img.height - w) * y) / 100,
    w,
    w,
    0,
    0,
    c.width,
    c.height,
  );
  return compress(c, 180000);
}
export async function read(file, progress, job = {}) {
  if (file.size > 16 * 1024 * 1024) throw Error("Use um arquivo de até 16 MB.");
  let ocr, workerPath, doc;
  const notes = [
    ...(job.saved?.notes ||
      new Array(job.saved?.pages?.length || 0).fill(null)),
  ];
  function result(pages) {
    const text = pages.join("\n");
    const other = pages.map((part, i) => notes[i]?.original ?? part).join("\n");
    const ocrPages = notes.filter((item) => item?.ocr);
    const uncertain = [
      ...new Set(ocrPages.flatMap((item) => item.uncertain)),
    ].slice(0, 6);
    job.review?.({
      other: other !== text ? other : "",
      sourceOrder: false,
      ocr: ocrPages.length > 0,
      uncertain,
    });
    return text;
  }
  function arrange(original, boxes, width, scan = false) {
    const arranged = columnText(boxes, width);
    const uncertain = scan
      ? boxes
          .filter(
            (b) =>
              (b.confidence < 65 || suspectEmail(b.text)) &&
              /[\p{L}\d]/u.test(b.text),
          )
          .sort(
            (a, b) =>
              Number(suspectEmail(b.text)) - Number(suspectEmail(a.text)) ||
              a.confidence - b.confidence,
          )
          .map((b) => b.text.slice(0, 45))
          .slice(0, 6)
      : [];
    notes.push({
      original: arranged && arranged !== original ? original : undefined,
      ocr: scan,
      uncertain,
    });
    return arranged || original;
  }
  async function recognize(source) {
    progress("Lendo a imagem no seu aparelho…");
    if (!ocr) {
      const [{ createWorker }, { default: por }] = await Promise.all([
        import("tesseract.js"),
        import("@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz"),
      ]);
      workerPath = URL.createObjectURL(
        new Blob(
          [
            "self.addEventListener('message',({data})=>{if(data.action==='initialize')data.payload.langs='por'});",
            OCR_WORKER,
          ],
          { type: "text/javascript" },
        ),
      );
      ocr = await createWorker([{ code: "por", data: por.slice() }], 1, {
        workerPath,
        workerBlobURL: false,
        cacheMethod: "none",
        errorHandler: console.warn,
      });
    }
    if (job.stop?.()) throw Error("Pausa solicitada.");
    const { data } = await ocr.recognize(
      source,
      { rotateAuto: true },
      { text: true, tsv: true },
    );
    return arrange(
      data.text.trim(),
      ocrBoxes(data.tsv || ""),
      source.width,
      true,
    );
  }
  try {
    if (
      /\.docx$/i.test(file.name) ||
      file.type ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      progress("Lendo o texto do Word…");
      const { readWord } = await import("./docx");
      return await readWord(file, job.stop);
    }
    if (/\.doc$/i.test(file.name))
      throw Error("Escolha um arquivo do Word salvo como DOCX ou PDF.");
    if (file.type.startsWith("image/") || /\.(png|jpe?g)$/i.test(file.name)) {
      const prepared = await scanCanvas(file);
      if (job.stop?.()) return null;
      const source = job.preview ? await job.preview(prepared) : prepared;
      if (!source || job.stop?.()) return null;
      return result([await recognize(source)]);
    }
    if (file.name.toLowerCase().endsWith(".txt")) return await file.text();
    const buffer = await file.arrayBuffer();
    const fingerprint = job.page
      ? Array.from(
          new Uint8Array(await crypto.subtle.digest("SHA-256", buffer)),
        ).join("-")
      : "";
    if (job.saved && job.saved.fingerprint !== fingerprint)
      throw Error("Escolha o mesmo arquivo ou descarte a leitura anterior.");
    doc = await openPDF(new Uint8Array(buffer));
    if (doc.numPages > 20) throw Error("Escolha um PDF com até 20 páginas.");
    const pages = job.saved ? [...job.saved.pages] : [];
    for (let n = pages.length + 1; n <= doc.numPages; n++) {
      if (job.stop?.()) throw Error("Pausa solicitada.");
      progress("Lendo página " + n + " de " + doc.numPages);
      const page = await doc.getPage(n);
      const view = page.getViewport({ scale: 1 });
      const { items } = await page.getTextContent();
      const content = items
        .map((item) => (item.str || "") + (item.hasEOL ? "\n" : " "))
        .join("")
        .split("\n")
        .map((line) => line.trim().replace(/[ \t]+/g, " "))
        .join("\n")
        .trim();
      if (content)
        pages.push(arrange(content, pdfBoxes(items, view), view.width));
      else
        pages.push(
          await recognize(
            await raster(
              doc,
              n,
              Math.min(3, 2200 / Math.max(view.height, view.width)),
            ),
          ),
        );
      // A PDF can display a short label instead of its URL. Read annotation
      // targets locally, without following them. Keep both reading orders intact.
      const annotations = await page
        .getAnnotations({ intent: "display" })
        .catch(() => []);
      const links = [
        ...new Set(
          annotations
            .filter(
              (a) =>
                a.subtype === "Link" &&
                /^https?:\/\//i.test(a.url) &&
                contactLink(a.url),
            )
            .map((a) => a.url),
        ),
      ].slice(0, 30);
      if (links.length) {
        const suffix = "\n" + links.join("\n");
        pages[pages.length - 1] += suffix;
        const note = notes.at(-1);
        if (note?.original) note.original += suffix;
      }
      if (job.page)
        await job.page({
          name: file.name,
          fingerprint,
          total: doc.numPages,
          pages: [...pages],
          notes: [...notes],
        });
      if (job.stop?.()) throw Error("Pausa solicitada.");
    }
    return result(pages);
  } finally {
    await doc?.destroy();
    await ocr?.terminate();
    if (workerPath) URL.revokeObjectURL(workerPath);
  }
}
