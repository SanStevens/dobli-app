import { colors } from "./pdf";
import {
  palette,
  cleanFormat,
  sections,
  defaultOrder,
  printBytes,
  formattedSite,
  inspectPDF,
} from "./format";
import { openPDF, raster, cropPhoto } from "./read";
import { still } from "./catalog";
import { paperCheck } from "./paper-check";
import {
  createElement,
  ArrowUp,
  ArrowDown,
  Check,
  X,
  RotateCcw,
  GripVertical,
  ZoomIn,
  ZoomOut,
} from "lucide";
const icon = (i) => createElement(i).outerHTML;
const choice = (k, title, values, current) =>
  "<label>" +
  title +
  '<select name="' +
  k +
  '">' +
  Object.entries(values)
    .map(
      ([value, name]) =>
        '<option value="' +
        value +
        '" ' +
        (value === current ? "selected" : "") +
        ">" +
        name +
        "</option>",
    )
    .join("") +
  "</select></label>";
export function studio({ data, model, style, portfolio, pdf, format, quiet }) {
  const el = document.createElement("dialog");
  const f = cleanFormat(format);
  let order = f.order || defaultOrder(model),
    token = 0,
    timer,
    ready = false,
    drag,
    cropped;
  const colorsList = { "": "Original", ...palette };
  el.className = "review studio" + (portfolio ? " p" : "");
  el.setAttribute("aria-label", "Personalizar modelo");
  el.innerHTML =
    '<header><h2>Personalizar</h2><button aria-label="Cancelar" data-close>' +
    icon(X) +
    "</button></header>" +
    '<section class="studioPane"><div class="stage" aria-busy="true"></div><button type="button" class="magnify" hidden aria-label="Ampliar folha">' +
    icon(ZoomIn) +
    '</button><small role="status"></small></section>' +
    (portfolio
      ? choice(
          "view",
          "Ver prévia",
          {
            phone: "Site no celular",
            desktop: "Site no computador",
            pdf: "PDF em A4",
          },
          pdf ? "pdf" : "phone",
        )
      : "") +
    "<fieldset><legend>Cor de destaque</legend>" +
    Object.entries(colorsList)
      .map(
        ([value, label]) =>
          '<label title="' +
          label +
          '"><input type="radio" name="color" aria-label="' +
          label +
          '" value="' +
          value +
          '" ' +
          ((f.color || "") === value ? "checked" : "") +
          '><span style="--tone:#' +
          colors[value || model.color] +
          '">' +
          (value ? icon(Check) : icon(RotateCcw)) +
          "</span></label>",
      )
      .join("") +
    "</fieldset>" +
    '<div class="pairControls">' +
    choice(
      "font",
      "Tipografia",
      {
        "": "Original",
        inter: "Inter",
        lora: portfolio ? "Com serifa" : "Lora",
      },
      f.font,
    ) +
    choice(
      "density",
      "Espaçamento",
      {
        "": "Original",
        compact: "Compacto",
        airy: "Amplo",
        fit: "Ajustar ao A4",
      },
      f.density,
    ) +
    "</div>" +
    (data.photo
      ? choice(
          "photo",
          "Foto de perfil",
          {
            "": "Original",
            circle: "Redonda",
            square: "Quadrada",
            none: "Ocultar",
          },
          f.photo,
        )
      : "") +
    (data.photo
      ? '<details><summary>Ajustar enquadramento</summary><canvas class="crop" width="200" height="200"></canvas><label>Ampliar<input type="range" name="scale" min="100" max="250" value="100"></label><label>Posição horizontal<input type="range" name="x" value="50"></label><label>Posição vertical<input type="range" name="y" value="50"></label><small>O recorte se aplica à foto deste documento.</small></details>'
      : "") +
    (portfolio
      ? paperCheck({
          name: "still",
          title: "Desativar animações no site",
          checked: f.still,
        })
      : "") +
    '<details><summary>Ordem das seções no PDF</summary><small>Arraste ou use as setas. Seções vazias ficam de fora.</small><div class="sequence"></div></details>' +
    "<button data-reset>" +
    icon(RotateCcw) +
    'Restaurar o modelo original</button><footer><button data-apply class="primary" disabled>' +
    icon(Check) +
    "Aplicar alterações</button></footer>";
  const $ = (q) => el.querySelector(q),
    pane = $(".stage"),
    status = $("[role=status]"),
    apply = $("[data-apply]");
  const val = (name) => $("[name=" + name + "]")?.value;
  const prefs = () =>
    cleanFormat({
      color: $("[name=color]:checked").value,
      font: val("font"),
      photo: val("photo"),
      still: $("[name=still]")?.checked,
      density: val("density"),
      order:
        f.order || order.join() !== defaultOrder(model).join()
          ? order
          : undefined,
    });
  const paint = () => {
    const seq = ++token;
    ready = false;
    apply.disabled = true;
    clearTimeout(timer);
    pane.setAttribute("aria-busy", "true");
    status.textContent = "Atualizando prévia…";
    timer = setTimeout(async () => {
      let doc;
      try {
        const format = prefs(),
          view = val("view");
        const photo = await cropPhoto(
          data.photo,
          Number(val("scale")) / 100,
          +val("x"),
          +val("y"),
        );
        if (seq !== token) return;
        cropped = photo;
        if (photo) {
          const img = new Image();
          img.src = photo;
          await img.decode();
          if (seq !== token) return;
          $(".crop").getContext("2d").drawImage(img, 0, 0, 200, 200);
        }
        const content = { ...data, photo };
        if (portfolio && view !== "pdf") {
          const frame = document.createElement("iframe");
          frame.title = "Prévia do site";
          frame.setAttribute("sandbox", "allow-scripts");
          const html = formattedSite(content, style, format);
          frame.srcdoc = quiet ? still(html) : html;
          const w = view === "desktop" ? 1200 : 390,
            scale = Math.min(1, pane.clientWidth / w);
          frame.style.cssText =
            "width:" +
            w +
            "px;height:" +
            Math.ceil(pane.clientHeight / scale) +
            "px;transform-origin:top left;transform:scale(" +
            scale +
            ")";
          $(".magnify").hidden = true;
          pane.classList.add("web");
          pane.replaceChildren(frame);
          status.textContent =
            view === "desktop" ? "Prévia no computador" : "Prévia no celular";
        } else {
          doc = await openPDF(
            await printBytes(content, model, portfolio, format),
          );
          if (seq !== token) return;
          const page = await raster(doc, 1, 1.3),
            report = await inspectPDF(doc);
          if (seq !== token) return;
          $(".magnify").hidden = false;
          pane.classList.remove("web");
          pane.replaceChildren(page);
          pane.scrollTop = 0;
          status.textContent =
            report.warnings[0] ||
            "Prévia da primeira página · " +
              report.pages +
              " " +
              (report.pages === 1 ? "folha" : "folhas") +
              " A4";
        }
        ready = true;
        apply.disabled = false;
        pane.setAttribute("aria-busy", "false");
      } catch {
        if (seq === token)
          status.textContent =
            "Não consegui mostrar a prévia. Tente outro ajuste.";
      } finally {
        await doc?.destroy();
      }
    }, 75);
  };
  function move(i, j) {
    if (i === j || i < 0 || j < 0 || j >= order.length) return;
    order = [...order];
    order.splice(j, 0, ...order.splice(i, 1));
    rows();
    paint();
  }
  function rows() {
    $(".sequence").innerHTML = order
      .map(
        (k, i) =>
          '<div draggable="true" data-row="' +
          i +
          '"><span class="grip" aria-hidden="true">' +
          icon(GripVertical) +
          "</span><b>" +
          sections[k] +
          "</b>" +
          [-1, 1]
            .map(
              (v) =>
                '<button aria-label="' +
                (v < 0 ? "Subir " : "Descer ") +
                sections[k] +
                '" data-dir="' +
                v +
                '" ' +
                (order[i + v] ? "" : "disabled") +
                ">" +
                icon(v < 0 ? ArrowUp : ArrowDown) +
                "</button>",
            )
            .join("") +
          "</div>",
      )
      .join("");
  }
  const list = $(".sequence");
  let finger = null;
  list.onpointerdown = (e) => {
    if (e.pointerType === "mouse" || !e.target.closest(".grip")) return;
    e.preventDefault();
    const row = e.target.closest("[data-row]");
    list.setPointerCapture(e.pointerId);
    finger = { id: e.pointerId, from: +row.dataset.row, row };
    row.classList.add("lifting");
  };
  function clearFinger() {
    list
      .querySelectorAll(".lifting,.targetRow")
      .forEach((el) => el.classList.remove("lifting", "targetRow"));
    finger = null;
  }
  list.onpointermove = (e) => {
    if (finger?.id !== e.pointerId) return;
    const target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("[data-row]");
    list.querySelector(".targetRow")?.classList.remove("targetRow");
    if (target && list.contains(target)) target.classList.add("targetRow");
  };
  list.onpointercancel = clearFinger;
  list.onpointerup = (e) => {
    if (finger?.id !== e.pointerId) return;
    const start = finger.from,
      target = list.querySelector(".targetRow");
    clearFinger();
    if (target) move(start, +target.dataset.row);
  };
  el.ondragstart = (e) => {
    drag = +e.target.closest("[data-row]")?.dataset.row;
    if (Number.isInteger(drag))
      e.dataTransfer.setData("text/plain", String(drag));
  };
  el.ondragover = (e) => e.preventDefault();
  el.ondrop = (e) => {
    e.preventDefault();
    const target = e.target.closest("[data-row]");
    if (target && Number.isInteger(drag)) move(drag, +target.dataset.row);
    drag = null;
  };
  rows();
  el.oninput = paint;
  el.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.matches(".magnify")) {
      const expanded = pane.classList.toggle("expanded");
      b.innerHTML = icon(expanded ? ZoomOut : ZoomIn);
      b.setAttribute(
        "aria-label",
        expanded ? "Ver folha inteira" : "Ampliar folha",
      );
      pane.scrollTop = 0;
      return;
    }
    if (b.hasAttribute("data-close")) return el.close();
    if (b.hasAttribute("data-reset")) {
      for (const s of el.querySelectorAll("select:not([name=view])"))
        s.value = "";
      $("[name=color]").checked = true;
      if ($("[name=still]")) $("[name=still]").checked = false;
      for (const r of el.querySelectorAll("input[type=range]"))
        r.value = r.defaultValue;
      delete f.order;
      order = defaultOrder(model);
      rows();
      paint();
    }
    if (b.dataset.dir) {
      const i = +b.closest("[data-row]").dataset.row;
      move(i, i + Number(b.dataset.dir));
    }
    if (b === apply && ready) el.close("apply");
  };
  document.body.append(el);
  el.showModal();
  paint();
  const onResize = () => {
    if (portfolio && val("view") !== "pdf") paint();
  };
  window.addEventListener("resize", onResize);
  return new Promise((resolve) => {
    el.onclose = () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(timer);
      token++;
      const value =
        el.returnValue === "apply" ? { format: prefs(), photo: cropped } : null;
      el.remove();
      resolve(value);
    };
  });
}
