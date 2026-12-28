import { enhance } from "./field-kit";
import {
  createElement,
  Plus,
  ChevronUp,
  ChevronDown,
  Trash2,
  PenLine,
  ArrowLeft,
  ArrowRight,
  Check,
  X,
  ImagePlus,
  Eye,
  EyeOff,
  Images,
} from "lucide";
import { esc } from "./site";
import { paperCheck } from "./paper-check";
import { ask } from "./feedback";
import { jpeg } from "./read";
import { comparison } from "./work-view";
import { moveItem } from "./works.mjs";
const icon = (i) => createElement(i).outerHTML;
function freePhotos(list, groups, editing = -1) {
  const used = new Set(
    groups.flatMap((g, i) => (i === editing ? [] : g.photos)),
  );
  return list.map((_, i) => i).filter((i) => !used.has(i));
}
const action = (op, i = "") => 'data-action="work:' + op + ":" + i + '"';
export function workManager(data, profile = false) {
  const groups = data.workGroups || [],
    free = freePhotos(data.gallery, groups);
  const organized = !!data.workGroups;
  return `<div class="workManager">
 <div class="recordHeading"><b>Meus projetos</b><small>${data.gallery.length} de 12 fotos</small></div>
 ${organized ? `<small>${groups.filter((g) => g.show).length} de ${groups.length} projetos selecionados. Fotos avulsas ficam de fora.</small>` : "<small>Agrupe fotos, conte o que fez e compare o antes e o depois.</small>"}
 ${groups
   .map(
     (g, i) => `<article class="workCard">
 <button ${action("edit", i)}><img loading="lazy" alt="" src="${esc(data.gallery[g.photos[0]])}"><span>${esc(g.title)}<small>${g.photos.length === 1 ? "1 foto" : g.photos.length + " fotos"}${g.compare ? " · Antes e depois" : ""}</small></span>${icon(PenLine)}</button>
 <div><button ${action("toggle", i)} aria-pressed="${g.show}" aria-label="${g.show ? "Retirar da seleção" : "Selecionar projeto"} ${esc(g.title)}">${icon(g.show ? Eye : EyeOff)}${g.show ? "Selecionado" : "Incluir"}</button>
 ${groups.length > 1 ? `<button ${action("up", i)} aria-label="Subir projeto" ${!i ? "disabled" : ""}>${icon(ChevronUp)}</button><button ${action("down", i)} aria-label="Descer projeto" ${i === groups.length - 1 ? "disabled" : ""}>${icon(ChevronDown)}</button>` : ""}
 <button ${action("remove", i)} aria-label="Remover projeto">${icon(Trash2)}</button></div></article>`,
   )
   .join("")}
 ${free.length || data.gallery.length < 12 ? `<button class="workAdd" ${action("new")}>${icon(Plus)}Criar projeto</button>` : ""}
 ${free.length ? `<b>Fotos avulsas</b><small>${organized ? "Escolha essas fotos ao criar ou editar um projeto." : "Na galeria simples, todas as fotos entram no documento."}</small><div class="chips photos">${free.map((i) => `<button data-action="${profile ? "dropWork" : "delete"}:${i}" aria-label="Remover foto ${i + 1}"><img src="${esc(data.gallery[i])}" loading="lazy" alt="">${icon(Trash2)}</button>`).join("")}</div>` : ""}
 ${organized && !groups.length && free.length ? `<button ${action("simple")}>${icon(Images)}Voltar à galeria simples</button>` : ""}
 </div>`;
}
export function workChoices(data, coral) {
  return (
    '<div class="recordPick"><b>Projetos com fotos</b><small>Os projetos marcados entram no novo documento com as fotos. Confira a prévia.</small>' +
    data.workGroups
      .map((g, i) =>
        paperCheck({
          name: "take-work",
          title: g.title,
          value: i,
          detail:
            g.photos.length +
            (g.photos.length === 1 ? " foto" : " fotos") +
            (g.compare ? " · Antes e depois" : ""),
          coral,
        }),
      )
      .join("") +
    "</div>"
  );
}
function form(data, index, profile, sync, coral) {
  const groups = data.workGroups || [],
    old = groups[index],
    pool = data.gallery.slice(),
    selected = old?.photos.slice() || [];
  const d = document.createElement("dialog");
  d.className = "review recordForm projectForm" + (coral ? " p" : "");
  d.setAttribute("aria-labelledby", "workTitle");
  d.innerHTML = `<header><h2 id="workTitle">${old ? "Editar projeto" : "Criar projeto"}</h2><button data-close aria-label="Cancelar">${icon(X)}</button></header>
 <form><div class="recordFields">
 <label>Nome do projeto<input name="title" maxlength="100" placeholder="Ex.: Coleção de verão" value="${esc(old?.title)}"></label>
 <label>O que você fez? (opcional)<textarea name="description" rows="2" maxlength="1200" placeholder="Conte um pouco sobre o trabalho">${esc(old?.description)}</textarea></label>
 <div class="recordHeading"><b>Fotos do projeto</b><small data-count></small></div>
 <div class="workOrder"></div><div class="workPool"></div>
 <button type="button" class="workAdd" data-pick>${icon(ImagePlus)}Adicionar fotos</button>
 <div data-pair>${paperCheck({ id: "comparePhotos", title: "Comparar antes e depois", detail: "A primeira foto é o antes. A segunda é o depois.", checked: old?.compare, coral })}</div>
 <div data-preview></div>
 ${paperCheck({ id: "includeWork", title: "Incluir no documento", detail: profile ? "Ao usar meu perfil completo." : "Mostrar este projeto na prévia e na exportação.", checked: old?.show, coral })}
 <small>${data.workGroups ? "" : "Ao criar o primeiro projeto, as fotos avulsas saem da prévia e ficam guardadas. "}${profile ? "Confirme também em Salvar meu perfil. " : ""}${sync ? "A sincronização está ativa. Sua conta receberá também os projetos fora da seleção." : "Nada será publicado aqui."}</small>
 </div><footer><small role="alert"></small><button class="primary" type="submit">${icon(Check)}${profile ? "Confirmar projeto" : "Salvar projeto"}</button></footer></form>`;
  const $ = (s) => d.querySelector(s),
    alert = $("[role=alert]"),
    pair = $("#comparePhotos"),
    pick = $("[data-pick]");
  let output,
    loading = false;
  // Reuse decoded images while the person rearranges the project.
  const thumbnails = [];
  let before, after;
  function preview() {
    const box = $("[data-preview]");
    box.hidden = !pair.checked;
    if (pair.checked && before === selected[0] && after === selected[1]) return;
    before = pair.checked ? selected[0] : undefined;
    after = pair.checked ? selected[1] : undefined;
    box.innerHTML = pair.checked
      ? comparison(pool[selected[0]], pool[selected[1]], esc)
      : "";
    if (pair.checked)
      box.querySelector("input").oninput = (e) =>
        e.target.parentElement.style.setProperty("--cut", e.target.value + "%");
  }
  function draw() {
    alert.textContent = "";
    $("[data-count]").textContent =
      selected.length + (selected.length === 1 ? " foto" : " fotos");
    const free = freePhotos(pool, groups, index).filter(
      (i) => !selected.includes(i),
    );
    pick.hidden = pool.length >= 12;
    $("[data-pair]").hidden = selected.length < 2;
    if (selected.length < 2) pair.checked = false;
    $(".workOrder").innerHTML = selected
      .map(
        (
          i,
          n,
        ) => `<div><img alt="Foto ${n + 1}" data-thumb="${i}"><b>${pair.checked && n < 2 ? ["Antes", "Depois"][n] : n + 1}</b><div>
 <button type="button" data-prev="${n}" aria-label="Mover foto para trás" ${n === 0 ? "disabled" : ""}>${icon(ArrowLeft)}</button>
 <button type="button" data-next="${n}" aria-label="Mover foto para frente" ${n === selected.length - 1 ? "disabled" : ""}>${icon(ArrowRight)}</button>
 <button type="button" data-drop="${n}" aria-label="Tirar do projeto">${icon(X)}</button></div></div>`,
      )
      .join("");
    $(".workPool").innerHTML = free.length
      ? "<small>Toque para incluir no projeto.</small><div>" +
        free
          .map(
            (i) =>
              `<button type="button" data-choose="${i}" aria-label="Incluir foto ${i + 1}"><img alt="" data-thumb="${i}">${icon(Plus)}</button>`,
          )
          .join("") +
        "</div>"
      : "";
    for (const slot of d.querySelectorAll("[data-thumb]")) {
      const i = Number(slot.dataset.thumb);
      let img = thumbnails[i];
      if (!img) {
        img = thumbnails[i] = new Image();
        img.decoding = "async";
        img.src = pool[i];
      }
      img.alt = slot.alt;
      slot.replaceWith(img);
    }
    preview();
  }
  pair.onchange = () => {
    draw();
    if (pair.checked) $("[data-preview]").scrollIntoView({ block: "nearest" });
  };
  d.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-close")) return d.close();
    const { prev, next, drop, choose } = b.dataset;
    let target, previous;

    if (prev !== undefined || next !== undefined) {
      const n = Number(prev ?? next);
      if (
        !document.documentElement.classList.contains("quiet") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        previous = new Map(
          selected.map((id, j) => [
            id,
            $(".workOrder").children[j].getBoundingClientRect(),
          ]),
        );
      }
      target = n + (prev === undefined ? 1 : -1);
      [selected[n], selected[target]] = [selected[target], selected[n]];
    } else if (drop !== undefined) {
      if (+drop < 2) pair.checked = false;
      const [removed] = selected.splice(+drop, 1);
      // Discard unconfirmed uploads immediately, including their slot in the limit.
      if (removed >= data.gallery.length) {
        pool.splice(removed, 1);
        thumbnails.splice(removed, 1);
        for (let n = 0; n < selected.length; n++)
          if (selected[n] > removed) selected[n]--;
      }
    } else if (choose !== undefined) {
      selected.push(+choose);
      target = selected.length - 1;
    } else return;
    draw();
    if (previous) {
      selected.forEach((id, n) => {
        const el = $(".workOrder").children[n],
          from = previous.get(id),
          to = el.getBoundingClientRect();
        const dx = from.left - to.left,
          dy = from.top - to.top;
        if (dx || dy)
          el.animate?.(
            [
              {
                transform: "translate(" + dx + "px," + dy + "px)",
                opacity: 0.72,
              },
              { transform: "none", opacity: 1 },
            ],
            { duration: 240, easing: "cubic-bezier(.2,.8,.25,1)" },
          );
      });
    }
    if (target !== undefined)
      $(".workOrder").children[target]?.scrollIntoView({ block: "nearest" });
  };
  pick.onclick = async () => {
    if (
      loading ||
      !(await ask(
        "Autorizar a leitura?",
        "<p>Escolha fotos que você tem permissão para usar. O Dobli reduz as imagens neste aparelho e só guarda as que você confirmar no projeto.</p>" +
          (sync
            ? "<p>As fotos confirmadas também vão para sua conta.</p>"
            : ""),
        "Autorizar e escolher",
      )) ||
      !d.open
    )
      return;
    const picker = document.createElement("input");
    picker.type = "file";
    picker.multiple = true;
    picker.accept = "image/*";
    picker.onchange = async () => {
      if (!d.open || !picker.files.length) return;
      if (picker.files.length > 12 - pool.length) {
        alert.textContent =
          "Escolha até " + (12 - pool.length) + " fotos desta vez.";
        return;
      }
      loading = pick.disabled = $("button.primary").disabled = true;
      const extra = [];
      try {
        for (const file of picker.files) {
          if (!d.open) return;
          pick.textContent =
            "Preparando foto " +
            (extra.length + 1) +
            " de " +
            picker.files.length;
          extra.push(await jpeg(file));
        }
        if (!d.open) return;
        for (const img of extra) selected.push(pool.push(img) - 1);
        draw();
        $(".workOrder").scrollIntoView({ block: "nearest" });
      } catch {
        alert.textContent = "Não consegui ler a seleção. Tente outra foto.";
      } finally {
        loading = pick.disabled = $("button.primary").disabled = false;
        pick.innerHTML = icon(ImagePlus) + "Adicionar fotos";
      }
    };
    picker.click();
  };
  return new Promise((resolve) => {
    d.onclose = () => {
      d.remove();
      resolve(output);
    };
    $("form").onsubmit = (e) => {
      e.preventDefault();
      if (loading) return;
      const title = $("[name=title]").value.trim(),
        description = $("[name=description]").value.trim();
      if (!title) {
        $("[name=title]").focus();
        alert.textContent = "Dê um nome ao seu projeto.";
        return;
      }
      if (!selected.length) {
        alert.textContent = "Escolha pelo menos uma foto.";
        return;
      }
      const gallery = data.gallery.slice();
      const photos = selected.map((i) =>
        i < galleryStart ? i : gallery.push(pool[i]) - 1,
      );
      const group = {
        title,
        description,
        photos,
        compare: pair.checked,
        show: $("#includeWork").checked,
      };
      const workGroups = groups.slice();
      if (old) workGroups[index] = group;
      else workGroups.push(group);
      output = { gallery, workGroups };
      if (!profile && d.querySelector("textarea[data-formatted]"))
        output.typeset = "v1";
      d.close();
    };
    const galleryStart = data.gallery.length;
    document.body.append(d);
    draw();
    enhance(d, "input[name=title],textarea[name=description]");
    d.showModal();
  });
}
export async function editWork(data, action, profile, sync, coral) {
  const [, op, index] = action.split(":"),
    i = index === "" ? -1 : Number(index),
    groups = data.workGroups || [],
    g = groups[i];
  if (
    op === "simple" &&
    !groups.length &&
    (await ask(
      "Usar todas as fotos?",
      "<p>As fotos avulsas voltarão à prévia e à exportação do documento.</p>",
      "Usar galeria simples",
    ))
  )
    return { workGroups: undefined };
  if (op === "new" || (op === "edit" && g))
    return form(data, i, profile, sync, coral);
  if (!g) return;
  if (
    op === "remove" &&
    (await ask(
      "Remover projeto?",
      "<p>O texto de " +
        esc(g.title) +
        " será removido. As fotos vão para as avulsas e ficam fora da exportação.</p>",
      "Remover projeto",
    ))
  )
    return { workGroups: groups.filter((_, n) => i !== n) };
  if (op === "toggle")
    return {
      workGroups: groups.map((group, n) =>
        n === i ? { ...group, show: !group.show } : group,
      ),
    };
  if (op === "up" || op === "down")
    return { workGroups: moveItem(groups, i, i + (op === "up" ? -1 : 1)) };
}
