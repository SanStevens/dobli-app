import { levelStyles } from "./levels.mjs";
import { colorGroups } from "./cv-design.mjs";
import { colors } from "./print-engine";
import {
  palette,
  sitePalette,
  cleanFormat,
  sections,
  layoutOrder,
  splitLayout,
  secondary,
  minSize,
  maxSize,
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
  PanelsTopLeft,
  Waves,
  Clapperboard,
  RotateCw,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  FileCheck2,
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
  const initial = layoutOrder(model);
  let order = layoutOrder(model, f.order),
    points = f.points ?? model.size,
    activeDoc,
    report,
    content,
    pageNumber = 1,
    fitBackup,
    fitNote = "",
    searching = false,
    token = 0,
    timer,
    ready = false,
    drag;
  const moving = portfolio && style.motion !== "none";
  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  let movement = f.movement || "";
  const motionChoices = [
    ["", "Original", PanelsTopLeft, "Mantém os movimentos deste modelo."],
    ["soft", "Suave", Waves, "Textos e fotos aparecem com movimentos curtos."],
    [
      "cinema",
      "Cinema",
      Clapperboard,
      "Fotos ganham profundidade e os projetos aparecem ao rolar.",
    ],
  ];
  const colorsList = { "": "Original", ...(portfolio ? sitePalette : palette) };
  const groupStarts = new Map(colorGroups.map((g) => [g.keys[0], g.name]));
  el.className = "review studio" + (portfolio ? " p" : "");
  el.setAttribute("aria-label", "Personalizar modelo");
  el.innerHTML =
    '<header><h2>Personalizar</h2><button aria-label="Cancelar" data-close>' +
    icon(X) +
    "</button></header>" +
    '<section class="studioPane"><div class="stage" aria-busy="true"></div><button type="button" class="magnify" hidden aria-label="Ampliar folha">' +
    icon(ZoomIn) +
    '</button><div class="leafNav" role="group" aria-label="Páginas do PDF" hidden><button data-turn="-1" aria-label="Página anterior">' +
    icon(ChevronLeft) +
    '</button><span aria-live="polite"></span><button data-turn="1" aria-label="Próxima página">' +
    icon(ChevronRight) +
    '</button></div><small role="status"></small></section>' +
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
    (moving
      ? `<section class="motionOptions" aria-label="Movimento do site">
      <div class="motionHeading"><b>Movimento do site</b><button type="button" data-replay aria-label="Rever animação">${icon(RotateCw)}Rever</button></div>
      <div class="motionButtons">${motionChoices.map(([key, text, shape]) => `<button type="button" data-motion-choice="${key}" aria-pressed="${movement === key}">${icon(shape)}${text}</button>`).join("")}</div>
      <small data-motion-help aria-live="polite"></small>
      ${paperCheck({ name: "still", title: "Desativar animações no site", checked: f.still, coral: true })}
    </section>`
      : "") +
    '<div class="printTools"><div class="fontScale"><b>Texto do PDF</b><button data-size="-0.5" aria-label="Diminuir texto">' +
    icon(Minus) +
    '</button><output aria-live="polite"></output><button data-size="0.5" aria-label="Aumentar texto">' +
    icon(Plus) +
    "</button></div>" +
    "<button data-fit hidden>" +
    icon(FileCheck2) +
    'Testar ajuste A4</button><small class="fitNote" aria-live="polite"></small></div>' +
    (portfolio
      ? "<fieldset><legend>Cor de destaque</legend>"
      : '<fieldset class="cvTones"><legend>Cor de destaque</legend>') +
    Object.entries(colorsList)
      .map(
        ([value, label]) =>
          (!portfolio && groupStarts.has(value)
            ? "<b>" + groupStarts.get(value) + "</b>"
            : "") +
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
          "</span>" +
          (!portfolio && !value ? "Usar cor original" : "") +
          "</label>",
      )
      .join("") +
    (portfolio
      ? ""
      : '<small class="currentTone" aria-live="polite"></small>') +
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
    (!portfolio && (data.skills || data.languages || f.meter)
      ? choice(
          "meter",
          "Níveis de habilidades e idiomas",
          {
            "": model.meter
              ? "Do modelo · " + levelStyles[model.meter]
              : "Original",
            ...levelStyles,
          },
          f.meter,
        )
      : "") +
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
      ? '<details><summary>Ajustar enquadramento</summary><canvas class="crop" width="200" height="200"></canvas><label>Ampliar<input type="range" name="scale" min="100" max="250" value="100"></label><label>Posição horizontal<input type="range" name="x" value="50"></label><label>Posição vertical<input type="range" name="y" value="50"></label><small>O recorte vale só para este modelo neste documento.</small></details>'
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
  const heading = el.querySelector("header h2");
  const subtitle = document.createElement("small");
  subtitle.textContent = style.name;
  heading.append(subtitle);
  const val = (name) => $("[name=" + name + "]")?.value;
  if (data.photo && f.crop) {
    for (const key of ["scale", "x", "y"])
      $("[name=" + key + "]").value = f.crop[key];
  }
  const prefs = () =>
    cleanFormat({
      color: $("[name=color]:checked").value,
      font: val("font"),
      meter: val("meter"),
      photo: val("photo"),
      still: $("[name=still]")?.checked,
      movement: moving ? movement : undefined,
      crop: data.photo
        ? { scale: +val("scale"), x: +val("x"), y: +val("y") }
        : f.crop,
      points: points === model.size ? undefined : points,
      density: val("density"),
      order: order.join() !== initial.join() ? order : undefined,
    });
  const nav = $(".leafNav"),
    tools = $(".printTools"),
    fit = $("[data-fit]");
  const isPrint = () => !portfolio || val("view") === "pdf";
  function dispose() {
    activeDoc?.destroy().catch(() => {});
    activeDoc = null;
  }
  function controls() {
    tools.hidden = !isPrint();
    if (moving) {
      $(".motionOptions").hidden = isPrint();
      const disabled = $("[name=still]").checked,
        muted = quiet || motionQuery.matches;
      for (const b of el.querySelectorAll("[data-motion-choice]")) {
        b.setAttribute(
          "aria-pressed",
          String(!disabled && b.dataset.motionChoice === movement),
        );
      }
      $("[data-replay]").disabled = disabled || muted || !ready;
      $("[data-motion-help]").textContent = disabled
        ? "O site será salvo sem animações."
        : muted
          ? "A prévia respeita a redução de movimento. O site seguirá a preferência de cada visitante."
          : motionChoices.find(([k]) => movement === k)[3];
    }
    $(".fontScale output").textContent =
      (points === model.size && val("density") === "fit" ? "Até " : "") +
      points.toLocaleString("pt-BR") +
      " pt";
    $('[data-size="-0.5"]').disabled = points <= minSize;
    $('[data-size="0.5"]').disabled = points >= maxSize;
    nav.hidden = !isPrint() || !(report?.pages > 1);
    nav.querySelector("span").textContent =
      pageNumber + " de " + (report?.pages || 1);
    $('[data-turn="-1"]').disabled = !ready || pageNumber <= 1;
    $('[data-turn="1"]').disabled = !ready || pageNumber >= report?.pages;
    fit.hidden = !isPrint() || !(fitBackup || report?.pages > 1);
    fit.disabled = !ready || searching;
    fit.innerHTML =
      icon(fitBackup ? RotateCcw : FileCheck2) +
      (fitBackup ? "Desfazer ajuste A4" : "Testar ajuste A4");
    $(".fitNote").textContent = fitNote;
  }
  function startUpdate() {
    ready = false;
    apply.disabled = true;
    pane.setAttribute("aria-busy", "true");
    status.textContent = "Atualizando prévia…";
    controls();
  }
  function finish(message) {
    ready = true;
    pane.setAttribute("aria-busy", "false");
    status.textContent = message;
    apply.disabled = false;
    controls();
  }
  function failed(seq) {
    if (seq !== token) return;
    pane.setAttribute("aria-busy", "false");
    status.textContent = "Não consegui mostrar a prévia. Tente outro ajuste.";
  }
  async function showPage(doc, n, seq) {
    const target = Math.max(1, Math.min(n, doc.numPages));
    const canvas = await raster(doc, target, 1.45);
    if (seq !== token) return;
    pageNumber = target;
    $(".magnify").hidden = false;
    pane.classList.remove("web");
    pane.replaceChildren(canvas);
    pane.scrollTop = 0;
    const warning =
      report.warnings.find((w) => w.includes("página " + target + ".")) ||
      report.warnings[0];
    finish(warning || (report.pages === 1 ? "1 folha A4" : ""));
  }
  const paint = (keepFit = false) => {
    if (!keepFit) {
      fitBackup = null;
      fitNote = "";
    }
    const seq = ++token;
    searching = false;
    clearTimeout(timer);
    dispose();
    startUpdate();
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
        // This preview already contains the working crop.
        delete format.crop;
        if (photo) {
          const img = new Image();
          img.src = photo;
          await img.decode();
          if (seq !== token) return;
          $(".crop").getContext("2d").drawImage(img, 0, 0, 200, 200);
        }
        content = { ...data, photo };
        if (!isPrint()) {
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
          finish(
            view === "desktop" ? "Prévia no computador" : "Prévia no celular",
          );
        } else {
          const bytes = await printBytes(content, model, portfolio, format);
          if (seq !== token) return;
          doc = await openPDF(bytes);
          if (seq !== token) return;
          const checked = await inspectPDF(doc);
          if (seq !== token) return;
          report = checked;
          activeDoc = doc;
          doc = null;
          await showPage(activeDoc, pageNumber, seq);
        }
      } catch {
        failed(seq);
      } finally {
        await doc?.destroy();
      }
    }, 65);
  };
  async function testFit() {
    if (!ready || !isPrint() || searching) return;
    if (fitBackup) {
      points = fitBackup.points;
      $("[name=density]").value = fitBackup.density;
      pageNumber = fitBackup.page;
      paint();
      return;
    }
    // Try tighter leading before decreasing the font in half-point steps.
    const seq = ++token,
      before = report.pages,
      original = prefs();
    searching = true;
    fitNote = "Comparando as folhas…";
    startUpdate();
    try {
      for (
        let size = points;
        size >= Math.max(minSize, points - 1.5);
        size -= 0.5
      ) {
        if (original.density === "compact" && size === points) continue;
        let candidate;
        try {
          const bytes = await printBytes(content, model, portfolio, {
            ...original,
            crop: undefined,
            density: "compact",
            points: size === model.size ? undefined : size,
          });
          if (seq !== token) return;
          candidate = await openPDF(bytes);
          if (seq !== token) return;
          if (candidate.numPages >= before) continue;
          const check = await inspectPDF(candidate);
          if (seq !== token) return;
          if (check.warnings.some((w) => !w.includes("pouco texto"))) continue;
          fitBackup = { points, density: val("density"), page: pageNumber };
          points = size;
          $("[name=density]").value = "compact";
          fitNote =
            "De " +
            before +
            " para " +
            check.pages +
            (check.pages === 1 ? " folha." : " folhas.") +
            " Confira antes de aplicar.";
          searching = false;
          dispose();
          activeDoc = candidate;
          candidate = null;
          report = check;
          await showPage(activeDoc, pageNumber, seq);
          return;
        } finally {
          await candidate?.destroy();
        }
      }
      if (seq !== token) return;
      fitNote =
        "Os ajustes testados não reduziram o número de folhas. Mantive seu formato.";
    } catch {
      if (seq !== token) return;
      if (fitBackup) {
        paint(true);
        return;
      }
      fitNote = "Não consegui comparar as folhas. Mantive seu formato.";
    } finally {
      if (seq === token && searching) {
        searching = false;
        finish(report.warnings[0] || "");
      }
    }
  }
  function move(i, j) {
    if (i === j || i < 0 || j < 0 || j >= order.length || !canMove(i, j))
      return;
    order = [...order];
    order.splice(j, 0, ...order.splice(i, 1));
    rows();
    paint();
  }
  const hasContent = (k) =>
    k === "contact"
      ? ["email", "contact", "city", "linkedin", "networks"].some((field) =>
          data[field]?.trim(),
        )
      : !!data[k]?.trim();
  const auxiliary = (i) => splitLayout(model) && secondary.includes(order[i]);
  const canMove = (i, j) => !!order[j] && auxiliary(i) === auxiliary(j);
  function rows() {
    $(".sequence").innerHTML = order
      .map(
        (k, i) =>
          (splitLayout(model) && (i === 0 || i === 4)
            ? '<small class="groupLabel">' +
              (i === 0 ? "Coluna principal" : "Outra coluna") +
              "</small>"
            : "") +
          '<div draggable="true" data-row="' +
          i +
          '"><span class="grip" aria-hidden="true">' +
          icon(GripVertical) +
          "</span><b>" +
          sections[k] +
          (hasContent(k) ? "" : "<small>Vazia</small>") +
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
                (canMove(i, i + v) ? "" : "disabled") +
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
    if (
      target &&
      list.contains(target) &&
      canMove(finger.from, +target.dataset.row)
    )
      target.classList.add("targetRow");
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
  function showTone() {
    if (portfolio) return;
    const k = $("[name=color]:checked").value || model.color;
    $(".currentTone").textContent = "Cor selecionada · " + palette[k];
    subtitle.textContent = style.name + " · " + palette[k];
  }
  showTone();
  el.oninput = () => {
    showTone();
    paint();
  };
  el.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-motion-choice")) {
      movement = b.dataset.motionChoice;
      $("[name=still]").checked = false;
      paint();
      return;
    }
    if (b.hasAttribute("data-replay")) {
      const frame = $(".stage iframe");
      if (frame && ready) {
        const copy = frame.cloneNode();
        frame.replaceWith(copy);
      }
      return;
    }
    if (b.dataset.turn && activeDoc && ready) {
      const seq = ++token;
      startUpdate();
      showPage(activeDoc, pageNumber + Number(b.dataset.turn), seq).catch(() =>
        failed(seq),
      );
      return;
    }
    if (b.dataset.size) {
      points = Math.max(
        minSize,
        Math.min(maxSize, points + Number(b.dataset.size)),
      );
      paint();
      return;
    }
    if (b.hasAttribute("data-fit")) return testFit();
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
      showTone();
      movement = "";
      if ($("[name=still]")) $("[name=still]").checked = false;
      for (const r of el.querySelectorAll("input[type=range]"))
        r.value = r.defaultValue;
      points = model.size;
      order = initial;
      pageNumber = 1;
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
  if (moving) motionQuery.addEventListener?.("change", controls);
  return new Promise((resolve) => {
    el.onclose = () => {
      window.removeEventListener("resize", onResize);
      if (moving) motionQuery.removeEventListener?.("change", controls);
      clearTimeout(timer);
      token++;
      dispose();
      const value = el.returnValue === "apply" ? { format: prefs() } : null;
      el.remove();
      resolve(value);
    };
  });
}
