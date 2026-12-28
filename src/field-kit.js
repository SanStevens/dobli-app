import { checkField, mask, tidy } from "./smart.mjs";
import { formats } from "./writing.mjs";
import { rich, styleSelection } from "./emphasis.mjs";
import {
  createElement,
  Check,
  X,
  List,
  ListOrdered,
  Bold,
  Italic,
  Undo2,
  Redo2,
  WandSparkles,
  TextCursorInput,
  Eraser,
} from "lucide";
import { esc } from "./site";
const icon = (i) => createElement(i).outerHTML;
const attr = {
  name: ["text", "name"],
  email: ["email", "email"],
  contact: ["tel", "tel"],
  city: ["text", "address-level2"],
  linkedin: ["url", "url"],
  networks: ["url", "off"],
  start: ["numeric", "off"],
  end: ["numeric", "off"],
  cep: ["numeric", "postal-code"],
};
const tools = [
  ["bold", "Negrito", Bold],
  ["italic", "Itálico", Italic],
  ["bullet", "Marcadores", List],
  ["number", "Numerar", ListOrdered],
  ["undo", "Desfazer", Undo2],
  ["redo", "Refazer", Redo2],
];
function write(input, value, formattedText = false) {
  if (!input.isConnected || input.value === value) return;
  if (formattedText) input.dataset.formatted = "true";
  input.value = value;
  input.dispatchEvent(
    Object.assign(new Event("input", { bubbles: true }), {
      smartEdit: true,
      formattedText,
    }),
  );
}
function sheet(input, proposal, format = false) {
  const original = input.value,
    dialog = document.createElement("dialog");
  dialog.className = "review typeSheet";
  const heading = format ? "Formatar texto" : "Minha sugestão";
  dialog.setAttribute("aria-label", heading);
  const options = format && formats(original);
  dialog.innerHTML = `<div class="typeHead"><h2>${heading}</h2><button aria-label="Fechar" data-do="close">${icon(X)}</button></div>
 <div class="typeScroll">
 ${format ? `<p>Selecione um trecho ou toque em uma linha para formatá-la.</p><div class="typeTools">${tools.map(([op, label, i]) => `<button data-do="${op}" aria-label="${label}" title="${label}">${icon(i)}</button>`).join("")}</div>` : `<small>Como você escreveu</small><p class="typeBefore">${esc(original)}</p><small>Minha sugestão</small>`}
 <textarea aria-label="Texto para conferir" rows="${format ? 3 : 2}" ${format ? "" : "readonly"}></textarea>
 ${format ? `<div class="typeChoices"><button data-do="tidy">${icon(WandSparkles)}Organizar texto</button>${original.includes("\n") ? '<button data-do="spacing">Ajustar parágrafos</button>' : ""}${options ? '<button data-do="sentence">Usar texto corrido</button>' : ""}${options?.list ? '<button data-do="list">Usar tópicos</button>' : ""}</div><small>No documento</small><div class="typeSample"></div>` : ""}
 <small role="alert"></small></div>
 <div class="typeActions"><button class="primary" data-do="apply">${icon(Check)}Aceitar</button><button data-do="edit">Editar</button><button data-do="close">Manter original</button></div>`;
  const area = dialog.querySelector("textarea"),
    alert = dialog.querySelector("[role=alert]");
  area.value = proposal;
  const history = [proposal];
  let index = 0;
  function update() {
    alert.textContent = "";
    if (!format) return;
    if (history[index] !== area.value) {
      history.splice(index + 1);
      history.push(area.value);
      if (history.length > 32) history.shift();
      index = history.length - 1;
    }
    dialog.querySelector("[data-do=undo]").disabled = index === 0;
    dialog.querySelector("[data-do=redo]").disabled =
      index === history.length - 1;
    dialog.querySelector(".typeSample").innerHTML = rich(area.value, esc);
  }
  area.oninput = update;
  update();
  dialog.onclose = () => dialog.remove();
  dialog.onclick = (e) => {
    const op = e.target.closest("button")?.dataset.do;
    if (!op) return;
    if (op === "close") return dialog.close();
    if (op === "apply") {
      if (input.maxLength > 0 && area.value.length > input.maxLength) {
        alert.textContent = "Use até " + input.maxLength + " caracteres.";
        return;
      }
      if (input.value !== original) {
        alert.textContent = "O campo mudou. Feche e confira a nova versão.";
        return;
      }
      write(input, area.value, format);
      dialog.close();
      return;
    }
    if (op === "edit") {
      area.readOnly = false;
      area.focus();
      return;
    }
    if (op === "undo" || op === "redo")
      area.value = history[(index += op === "undo" ? -1 : 1)];
    else if (op === "tidy") area.value = tidy(area.value);
    else if (op === "spacing")
      area.value = area.value.replace(
        /\n+/g,
        area.value.includes("\n\n") ? "\n" : "\n\n",
      );
    else if (op === "sentence" || op === "list") area.value = options[op];
    else {
      const [start, end, text] = styleSelection(
        area.value,
        area.selectionStart,
        area.selectionEnd,
        op,
      );
      area.setRangeText(text, start, end, "select");
    }
    update();
    area.focus({ preventScroll: true });
  };
  document.body.append(dialog);
  dialog.showModal();
  if (format) {
    area.focus();
    area.setSelectionRange(input.selectionStart, input.selectionEnd);
  }
}
let id = 0;
const keyOf = (el) => el.dataset.field || el.dataset.person || el.name || el.id;
export function enhance(
  scope,
  selector = "input[data-field],textarea[data-field],input[data-person],textarea[data-person],#raw,#proposal",
) {
  const fields = [...scope.querySelectorAll(selector)];
  for (const [idx, input] of fields.entries()) {
    if (input.readOnly || input.dataset.aided) continue;
    input.dataset.aided = "1";
    const key = keyOf(input),
      multi = input.tagName === "TEXTAREA",
      date = ["start", "end"].includes(key);
    const prose =
      multi &&
      [
        "experience",
        "education",
        "projects",
        "courses",
        "certificates",
        "bio",
        "description",
        "text",
        "proposal",
        "raw",
      ].includes(key);
    if (attr[key]) {
      const [mode, complete] = attr[key];
      input.inputMode = mode;
      input.autocomplete = complete;
      if (key === "contact" && !multi) input.type = "tel";
      if (["email", "url", "tel"].includes(mode)) {
        input.autocapitalize = "none";
        input.spellcheck = false;
        input.setAttribute("autocorrect", "off");
      }
    }
    const next = () =>
      fields
        .slice(idx + 1)
        .find(
          (el) =>
            el.isConnected &&
            !el.disabled &&
            !el.readOnly &&
            el.getClientRects().length,
        );
    if (!multi) {
      input.enterKeyHint = idx < fields.length - 1 ? "next" : "done";
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.isComposing && next()) {
          e.preventDefault();
          next().focus();
        }
      });
    }
    const slot = document.createElement("div");
    slot.className = "fieldHelp";
    slot.dataset.for = key;
    const target = input.closest("label") || input;
    target.after(slot);
    const msg = document.createElement("small");
    msg.id = "fieldNotice" + ++id;
    msg.setAttribute("aria-live", "polite");
    input.setAttribute(
      "aria-describedby",
      [input.getAttribute("aria-describedby"), msg.id]
        .filter(Boolean)
        .join(" "),
    );
    slot.append(msg);
    function button(title, symbol, fn, small = false) {
      const b = document.createElement("button");
      b.type = "button";
      b.title = title;
      b.setAttribute("aria-label", title);
      b.innerHTML = icon(symbol) + (small ? "" : title);
      b.onclick = (e) => {
        e.stopPropagation();
        fn();
      };
      slot.append(b);
      return b;
    }
    let suggestion, backup;
    const propose = button("Ver sugestão", WandSparkles, () =>
      sheet(input, suggestion),
    );
    const count = document.createElement("small");
    if (multi) slot.append(count);
    const format =
      prose &&
      button("Formatar", TextCursorInput, () =>
        sheet(input, input.value, true),
      );
    const clear = button(
      "Limpar campo",
      Eraser,
      () => {
        backup = input.value;
        write(input, "");
        input.focus();
      },
      true,
    );
    const undo = button("Desfazer limpeza", Undo2, () => write(input, backup));
    function refresh() {
      const value = input.value;
      if (value) backup = null;
      const peer =
        key === "end"
          ? scope.querySelector("[name=start]")
          : key === "networks"
            ? fields.find((n) => keyOf(n) === "linkedin")
            : null;
      const { issue, valid, proposal } = checkField(key, value, peer?.value);
      suggestion = proposal;
      if (multi)
        count.textContent = value.length
          ? value.length +
            (input.maxLength > 0 ? " de " + input.maxLength : "") +
            (value.length === 1 && input.maxLength < 0
              ? " caractere"
              : " caracteres")
          : "";
      propose.hidden = !proposal;
      clear.hidden = !value;
      undo.hidden = !backup;
      if (format) format.hidden = !value.trim();
      const editing = document.activeElement === input;
      msg.textContent =
        issue && (!editing || proposal) ? issue : valid ? "Formato válido" : "";
      if (
        scope.matches(".importReview") &&
        ["email", "contact"].includes(key) &&
        issue
      )
        msg.textContent = "";
      msg.className = issue ? "needsCheck" : "checkedField";
      if (issue && !editing) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
      slot.hidden = !value && !backup;
    }
    input.addEventListener("beforeinput", (e) => {
      if (
        !["contact", "cep", "start", "end"].includes(key) ||
        input.selectionStart !== input.selectionEnd ||
        !e.cancelable
      )
        return;
      const i = input.selectionStart,
        back = e.inputType === "deleteContentBackward";
      if (!back && e.inputType !== "deleteContentForward") return;
      const adjacent = input.value[back ? i - 1 : i];
      if (!adjacent || !/[() ./\-]/.test(adjacent)) return;
      const m = back
        ? input.value.slice(0, i).match(/\d\D*$/)
        : input.value.slice(i).match(/^\D*\d/);
      if (!m) return;
      e.preventDefault();
      input.setRangeText(
        "",
        back ? i - m[0].length : i,
        back ? i : i + m[0].length,
        "end",
      );
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    function process(e) {
      if (e.isComposing) return;
      if (date || key === "contact" || key === "cep") {
        const v = input.value,
          formatted = mask(key, v);
        if (v !== formatted) {
          const pos = input.selectionStart ?? v.length;
          let digits = v.slice(0, pos).replace(/\D/g, "").length;
          input.value = formatted;
          let cursor = 0;
          while (cursor < formatted.length && digits) {
            if (/\d/.test(formatted[cursor])) digits--;
            cursor++;
          }
          if (pos === v.length) cursor = formatted.length;
          input.setSelectionRange(cursor, cursor);
        }
      }
      refresh();
    }
    input.addEventListener("input", process);
    input.addEventListener("blur", refresh);
    input.addEventListener("refreshHelp", refresh);
    if (key === "networks" || key === "end")
      fields
        .find((n) => keyOf(n) === (key === "networks" ? "linkedin" : "start"))
        ?.addEventListener("input", refresh);
    refresh();
  }
}
