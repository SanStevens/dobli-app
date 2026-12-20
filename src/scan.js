import { createElement, RotateCw } from "lucide";
import { paperCheck } from "./paper-check";

// Limit the canvas before the local OCR worker creates its own pixel buffers.
export async function scanCanvas(file) {
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const { naturalWidth: w, naturalHeight: h } = image;
    const scale = Math.min(
      1,
      2200 / Math.max(w, h),
      Math.sqrt(3600000 / (w * h)),
    );
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function checkPhoto(source, portfolio) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "review checkPhoto" + (portfolio ? " p" : "");
    dialog.setAttribute("aria-labelledby", "scanTitle");
    dialog.innerHTML = `<h2 id="scanTitle">Dá para ler a foto?</h2>
      <p>Deixe o texto em pé. Se estiver apagado, experimente aumentar o contraste.</p>
      <canvas role="img" aria-label="Prévia da foto do currículo"></canvas>
      <button data-turn>Girar foto</button>
      ${paperCheck({ id: "contrastScan", title: "Aumentar o contraste" })}
      <button class="primary">Ler foto</button>
      <button data-back>Cancelar</button>`;
    const canvas = dialog.querySelector("canvas");
    const turn = dialog.querySelector("[data-turn]");
    const contrast = dialog.querySelector("input");
    turn.prepend(createElement(RotateCw));
    let angle = 0;
    const paint = () => {
      canvas.width = angle % 2 ? source.height : source.width;
      canvas.height = angle % 2 ? source.width : source.height;
      const ctx = canvas.getContext("2d");
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((angle * Math.PI) / 2);
      ctx.drawImage(source, -source.width / 2, -source.height / 2);
      if (contrast.checked) {
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = pixels.data;
        for (let i = 0; i < data.length; i += 4) {
          const gray =
            0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          data[i] = data[i + 1] = data[i + 2] = (gray - 148) * 1.65 + 148;
        }
        ctx.putImageData(pixels, 0, 0);
      }
    };
    turn.onclick = () => {
      angle = (angle + 1) % 4;
      paint();
    };
    contrast.onchange = paint;
    dialog.querySelector(".primary").onclick = () => dialog.close("read");
    dialog.querySelector("[data-back]").onclick = () => dialog.close();
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === "read" ? canvas : null);
    };
    paint();
    document.body.append(dialog);
    dialog.showModal();
  });
}
