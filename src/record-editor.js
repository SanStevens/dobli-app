import { levelNames, levelText } from "./levels.mjs";
import { enhance } from "./field-kit";
import { rich } from "./emphasis.mjs";
import {
  createElement,
  Plus,
  PenLine,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowDownWideNarrow,
  Check,
  X,
  Sparkles,
} from "lucide";
import { esc } from "./site";
import { ask, celebrate } from "./feedback";
import { paperCheck } from "./paper-check";
import { suggest, formats, wording, reviewNote } from "./writing.mjs";
import {
  kinds,
  recordsFor,
  asRows,
  displayRecord,
  chronological,
  validateRecord,
} from "./records.mjs";
const icon = (i) => createElement(i).outerHTML;
const action = (key, op, index = "") =>
  'data-action="record:' + key + ":" + op + ":" + index + '"';
export function recordGroup(data, key, legacy) {
  if (!Object.hasOwn(kinds, key)) return legacy;
  const kind = kinds[key],
    rows = recordsFor(data, key);
  const sortable =
    rows &&
    (kind.period || kind.date) &&
    chronological(rows).some((v, i) => v !== rows[i]);
  return `<section class="recordGroup" data-list="${key}" aria-label="${kind.label}">
    ${
      rows
        ? `<div class="recordHeading"><b>${kind.label}</b><span>${rows.length}</span></div>
    ${rows
      .map((item, i) => {
        const visible = displayRecord(key, item);
        const lines = (kind.level ? levelText(visible) : visible).split("\n");
        return `<article class="recordCard">
        <button ${action(key, "edit", i)} aria-label="Editar ${kind.one} ${i + 1}"><span><b>${esc(lines[0])}</b>${lines.length > 1 ? "<small>" + rich(lines.slice(1).join("\n"), esc) + "</small>" : ""}</span>${icon(PenLine)}</button>
        <div class="recordActions">
          ${rows.length > 1 ? `<button ${action(key, "up", i)} aria-label="Subir ${kind.one} ${i + 1}" ${i === 0 ? "disabled" : ""}>${icon(ArrowUp)}</button><button ${action(key, "down", i)} aria-label="Descer ${kind.one} ${i + 1}" ${i === rows.length - 1 ? "disabled" : ""}>${icon(ArrowDown)}</button>` : ""}
          <button ${action(key, "remove", i)} aria-label="Remover ${kind.one} ${i + 1}">${icon(Trash2)}Remover</button>
        </div>
      </article>`;
      })
      .join("")}
    ${sortable ? `<button ${action(key, "sort")}>${icon(ArrowDownWideNarrow)}Ordenar por data</button>` : ""}`
        : legacy
    }
    ${!rows && key === "experience" ? `<button data-organize ${action(key, "edit", 0)} ${data[key]?.trim() ? "" : "hidden"}>${icon(PenLine)}Completar com empresa e cargo</button>` : ""}
    <button class="recordAdd" ${action(key, "new")}>${icon(Plus)}Adicionar ${kind.one}</button>
  </section>`;
}
const input = (name, label, value, placeholder = "", date = false) =>
  `<label>${label}<input type="text" name="${name}" value="${esc(value)}" placeholder="${placeholder}" ${date ? 'maxlength="7"' : 'maxlength="180"'}></label>`;
function form(key, old, portfolio, profile, existing, seed) {
  const kind = kinds[key],
    legacyJob = key === "experience" && old?.text !== undefined,
    raw = old?.text !== undefined && !legacyJob;
  const value = legacyJob
    ? { description: old.text }
    : old || { description: seed };
  const title = (old ? "Editar " : "Adicionar ") + kind.one;
  const d = document.createElement("dialog");
  d.className = "review recordForm" + (portfolio ? " p" : "");
  d.setAttribute("aria-labelledby", "entryTitle");
  const fields = raw
    ? `<label>Texto anterior<textarea name="text" rows="6">${esc(old.text)}</textarea></label>`
    : input(
        "title",
        kind.title,
        value.title,
        key === "experience" ? "Ex.: Atendente" : "",
      ) +
      (kind.org
        ? input(
            "org",
            kind.org,
            value.org,
            key === "experience" ? "Ex.: Loja do Centro" : "",
          )
        : "") +
      (kind.period
        ? `<div class="recordDates"><div>${input("start", "Início", value.start, "03/2022", true)}</div><div>${input("end", "Fim", value.end, "2025", true)}</div></div>
    <small>Use mês e ano ou só o ano. Pode deixar em branco.</small>
    ${paperCheck({ title: kind.current, id: "entryCurrent", checked: value.current })}`
        : "") +
      (kind.date
        ? input("start", kind.date + " (opcional)", value.start, "2025", true)
        : "") +
      (kind.description
        ? `<label>${kind.description}<textarea name="description" rows="3" placeholder="Escreva do seu jeito">${esc(value.description)}</textarea></label>
    <button type="button" data-suggest>${icon(Sparkles)}Melhorar meu texto</button>
    <section class="recordSuggestion" hidden><b>Minha sugestão</b><small data-review-note></small><textarea aria-label="Texto sugerido" readonly></textarea>
    <div><button type="button" data-accept>${icon(Check)}Aceitar</button><button type="button" data-edit>${icon(PenLine)}Editar</button></div>
    <button type="button" data-other hidden>${icon(Sparkles)}Outra sugestão</button>
    <button type="button" data-original>Manter original</button></section>`
        : "") +
      (kind.level
        ? `<fieldset><legend>Nível (opcional)</legend>
     <div class="levelChoices">${levelNames.map((name, i) => `<button type="button" data-level="${i + 1}" aria-label="${name}" title="${name}" aria-pressed="${value.level === i + 1}"><span class="miniLevel" aria-hidden="true" style="--amount:${(i + 1) * 20}%"></span></button>`).join("")}</div>
     <output class="levelName" aria-live="polite"></output>
     <small>Toque na barra que combina com você. Toque de novo para tirar o nível.</small></fieldset>`
        : "");
  d.innerHTML = `<header><h2 id="entryTitle">${title}</h2><button data-close aria-label="Cancelar">${icon(X)}</button></header>
  <form><div class="recordFields">${legacyJob ? "<small>Seu texto está em “O que você fazia?”. Confira antes de salvar.</small>" : ""}${fields}
  <section class="recordExample"><b>No documento</b><p></p></section>
  ${profile ? "<small>Confirme em Salvar meu perfil para guardar as mudanças.</small>" : ""}
  </div><footer><small role="alert"></small><button type="submit" class="primary">${icon(Check)}${profile ? "Confirmar" : "Salvar"} ${kind.one}</button></footer></form>`;
  const $ = (q) => d.querySelector(q),
    field = (name) => $('[name="' + name + '"]');
  const current = $("#entryCurrent"),
    suggestion = $(".recordSuggestion"),
    error = $("[role=alert]");
  let result;
  function collect() {
    if (raw) return { text: field("text").value };
    const item = {};
    for (const name of ["title", "org", "start", "end", "description"]) {
      if (name === "end" && current?.checked) continue;
      const text = field(name)?.value.trim();
      if (text) item[name] = text;
    }
    if (current?.checked) item.current = true;
    const level = $("[data-level][aria-pressed=true]");
    if (level) item.level = Number(level.dataset.level);
    return item;
  }
  function preview() {
    error.textContent = "";
    if (current) {
      const end = field("end");
      end.disabled = current.checked;
      end.parentElement.parentElement.hidden = current.checked;
    }
    const item = collect(),
      visible = displayRecord(key, item);
    if ($(".levelName"))
      $(".levelName").textContent = levelNames[item.level - 1] || "Sem nível";
    $(".recordExample p").innerHTML =
      rich(kind.level ? levelText(visible) : visible, esc) ||
      "Preencha os dados para ver como fica.";
  }
  return new Promise((resolve) => {
    d.onclose = () => {
      d.remove();
      resolve(result);
    };
    $("[data-close]").onclick = () => d.close();
    d.oninput = (e) => {
      if (e.target === field("description") && suggestion) {
        suggestion.hidden = true;
        $("[data-suggest]").disabled = false;
      }
      preview();
    };
    for (const button of d.querySelectorAll("[data-level]")) {
      button.onclick = () => {
        const on = button.getAttribute("aria-pressed") === "true";
        for (const other of d.querySelectorAll("[data-level]"))
          other.setAttribute("aria-pressed", other === button && !on);
        preview();
      };
    }
    if (suggestion) {
      const proposal = suggestion.querySelector("textarea"),
        original = field("description");
      $("[data-suggest]").onclick = () => {
        if (!original.value.trim()) {
          original.focus();
          error.textContent =
            "Conte o que você fazia para receber uma sugestão.";
          return;
        }
        const choices = formats(original.value);
        proposal.value = choices?.sentence || suggest(original.value);
        $("[data-review-note]").textContent = reviewNote(
          choices,
          original.value,
          proposal.value,
        );
        $("[data-other]").hidden = !choices?.actions;
        proposal.readOnly = true;
        $("[data-suggest]").disabled = true;
        suggestion.hidden = false;
        suggestion.scrollIntoView({ block: "nearest" });
      };
      $("[data-other]").onclick = () => {
        const changed = wording(
          formats(original.value),
          proposal.value,
          "other",
        );
        if (!changed || !proposal.readOnly) return;
        proposal.value = changed;
        proposal.scrollTop = 0;
      };
      $("[data-edit]").onclick = () => {
        $("[data-review-note]").textContent =
          "Confira sua versão antes de aceitar.";
        $("[data-other]").hidden = true;
        proposal.readOnly = false;
        proposal.focus();
      };
      $("[data-accept]").onclick = () => {
        if (!proposal.value.trim()) {
          error.textContent = "Escreva o texto ou escolha Manter original.";
          return;
        }
        original.value = proposal.value;
        original.dispatchEvent(new Event("refreshHelp"));
        celebrate(icon(Check), false, d);
        suggestion.hidden = true;
        $("[data-suggest]").disabled = false;
        error.textContent = "";
        preview();
      };
      $("[data-original]").onclick = () => {
        suggestion.hidden = true;
        $("[data-suggest]").disabled = false;
        error.textContent = "";
        preview();
      };
    }
    $("form").onsubmit = (e) => {
      e.preventDefault();
      if (suggestion && !suggestion.hidden) {
        error.textContent = "Aceite a sugestão ou escolha Manter original.";
        suggestion.scrollIntoView({ block: "nearest" });
        return;
      }
      const item = collect();
      const warning = validateRecord(key, item);
      if (warning) {
        error.textContent = warning;
        return;
      }
      if (
        existing.some(
          (row) =>
            row !== old && displayRecord(key, row) === displayRecord(key, item),
        )
      ) {
        error.textContent = "Este item já está na lista.";
        return;
      }
      result = item;
      if (d.querySelector("textarea[data-formatted]"))
        Object.defineProperty(result, "formattedText", { value: true });
      d.close();
    };
    document.body.append(d);
    enhance(
      d,
      "input[name=title],input[name=org],input[name=start],input[name=end],textarea[name=description],textarea[name=text]",
    );
    preview();
    d.showModal();
  });
}
export async function changeRecord(data, key, op, i, portfolio, profile, seed) {
  if (!Object.hasOwn(kinds, key)) return;
  const rows = asRows(data, key).slice();
  if (op === "sort") {
    const ordered = chronological(rows);
    const body =
      "<p>Os itens em andamento vêm primeiro, seguidos pelos mais recentes. Textos sem data estruturada ficam na posição atual.</p><ol>" +
      ordered
        .map(
          (item) =>
            "<li>" + esc(displayRecord(key, item).split("\n")[0]) + "</li>",
        )
        .join("") +
      "</ol>";
    if (await ask("Usar esta ordem?", body, "Aplicar ordem")) return ordered;
    return;
  }
  if (op === "edit" && !rows[i]) return;
  if (op === "new" || op === "start" || op === "edit") {
    const record = await form(
      key,
      op === "edit" ? rows[i] : null,
      portfolio,
      profile,
      rows,
      seed,
    );
    if (!record) return;
    if (record.formattedText)
      Object.defineProperty(rows, "formattedText", { value: true });
    if (op === "edit") rows[i] = record;
    else rows.push(record);
    return rows;
  }
  if (!rows[i]) return;
  if (op === "remove") {
    if (
      !(await ask(
        "Remover " + kinds[key].one + "?",
        "<p>" +
          esc(
            kinds[key].level
              ? levelText(displayRecord(key, rows[i]))
              : displayRecord(key, rows[i]),
          ) +
          "</p>",
        "Remover",
      ))
    )
      return;
    rows.splice(i, 1);
  } else {
    const j = i + (op === "up" ? -1 : 1);
    if (!rows[j]) return;
    [rows[i], rows[j]] = [rows[j], rows[i]];
  }
  return rows;
}
