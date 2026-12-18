import * as reader from "pdfjs-dist/legacy/build/pdf.mjs";
import * as worker from "pdfjs-dist/legacy/build/pdf.worker.mjs";
import { createWorker } from "tesseract.js";
import por from "@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz";
globalThis.pdfjsWorker = worker;
export function openPDF(bytes) {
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
    c.width = w * scale;
    c.height = h * scale;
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
    return c.toDataURL("image/jpeg", 0.87);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function read(file, progress) {
  if (file.size > 16 * 1024 * 1024) throw Error("Use um arquivo de até 16 MB.");
  let ocr, workerPath, doc;
  async function recognize(source) {
    progress("Lendo a imagem no seu aparelho…");
    if (!ocr) {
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
    return (await ocr.recognize(source)).data.text;
  }
  try {
    if (file.type.startsWith("image/")) return await recognize(file);
    if (file.name.toLowerCase().endsWith(".txt")) return await file.text();
    doc = await openPDF(new Uint8Array(await file.arrayBuffer()));
    if (doc.numPages > 20) throw Error("Escolha um PDF com até 20 páginas.");
    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      progress("Lendo página " + n + " de " + doc.numPages);
      let page = await doc.getPage(n);
      const content = (await page.getTextContent()).items
        .map((x) => (x.str || "") + (x.hasEOL ? "\n" : " "))
        .join("")
        .trim();
      pages.push(
        content ||
          (await recognize(
            await raster(
              doc,
              n,
              Math.min(2, 2000 / Math.max(...page.view.map(Math.abs))),
            ),
          )),
      );
    }
    return pages.join("\n");
  } finally {
    await doc?.destroy();
    await ocr?.terminate();
    if (workerPath) URL.revokeObjectURL(workerPath);
  }
}
