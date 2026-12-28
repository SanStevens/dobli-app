import { enhance } from "./field-kit";
import { contactLink, isLinkedIn, linkId } from "./import-links.mjs";
import { esc } from "./site";
import { paperCheck } from "./paper-check";
import { analyzeEntries } from "./import-entries.mjs";
import { asRows, displayRecord } from "./records.mjs";
import { reviewItems } from "./text.mjs";

const labels = {
  name: "Nome",
  role: "Profissão ou área",
  city: "Cidade",
  email: "E-mail",
  contact: "Telefone",
  bio: "Resumo",
  experience: "Experiência",
  education: "Formação",
  courses: "Cursos",
  certificates: "Certificados",
  skills: "Habilidades",
  languages: "Idiomas",
  projects: "Projetos",
  linkedin: "LinkedIn",
  networks: "Redes e sites",
};
const lists = new Set([
  "experience",
  "education",
  "courses",
  "certificates",
  "skills",
  "languages",
  "projects",
  "networks",
]);
function card(key, previous, value, fresh, uncertain) {
  const title = labels[key];
  const needsReview =
    ["email", "contact"].includes(key) &&
    reviewItems({ [key]: value }).some((item) => item.key === key);
  return `<section data-part="${key}">
    ${paperCheck({ id: "use-" + key, title, checked: fresh && !uncertain && !needsReview && !["linkedin", "networks"].includes(key), detail: previous ? "Manter o que já tenho" : "Adicionar ao documento" })}
    ${uncertain ? "<small>Esse trecho veio sem título. Confira se está no campo certo antes de marcar.</small>" : ""}
    ${previous ? `<div class="existing"><b>Meu documento</b><p>${esc(previous)}</p></div>` : ""}
    <label>Texto do arquivo<textarea rows="${value.length > 45 || value.includes("\n") ? 3 : 1}" name="${key}" aria-label="${title} do arquivo" aria-describedby="check-${key}">${esc(value)}</textarea></label>
    <div class="entryReview" hidden></div>
    <small role="status" id="check-${key}"></small>
    ${previous && lists.has(key) ? `<label hidden>Como usar<select aria-label="Como usar o campo ${title}"><option value="append">Acrescentar</option><option value="replace">Substituir</option></select></label>` : ""}
  </section>`;
}
// Keep edits and decisions in the dialog. Only send selected fields on approval.
export function reviewImport(
  proposed,
  current,
  portfolio,
  syncing,
  skipped,
  uncertain = new Set(),
) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "review importReview" + (portfolio ? " p" : "");
    dialog.setAttribute("aria-labelledby", "importTitle");
    const keys = Object.keys(labels).filter((k) => proposed[k]?.trim());
    const before = (k) => current[k]?.trim() || "";
    const fresh = !Object.keys(labels).some((k) => before(k));
    const changed = keys.filter((k) => before(k) !== proposed[k].trim());
    const matches = keys.filter((k) => !changed.includes(k));
    const conflicts = changed.filter((k) => before(k));
    const ordered = [...conflicts, ...changed.filter((k) => !before(k))];
    dialog.innerHTML = `<div class="importFields"><h2 id="importTitle" tabindex="-1" autofocus>${changed.length ? "O que vamos usar?" : "Tudo igual por aqui"}</h2>
    <p>${!fresh && changed.length ? "Marque só o que quiser atualizar. O restante continua como está." : changed.length ? "Confira o texto. Só os campos marcados vão entrar no documento." : "Os dados que encontrei já estão no documento."}</p>
    ${changed.some((key) => ["networks", "linkedin"].includes(key)) ? "<p>Confira os links encontrados no arquivo. Marque só os que quer mostrar.</p>" : ""}
    ${skipped ? "<p>Deixei de fora linhas com dados pessoais, como endereço ou documentos. Confira o restante antes de aceitar.</p>" : ""}
    ${syncing && changed.length ? "<p>A sincronização está ligada. Os dados aprovados vão para sua conta.</p>" : ""}
    ${ordered.map((k) => card(k, before(k), proposed[k], fresh, uncertain.has(k))).join("")}
    ${matches.length ? `<p>Já está no documento</p><small>${matches.map((k) => labels[k]).join(" · ")}</small>` : ""}
    </div><div class="importActions">
    ${changed.length ? '<button class="primary" disabled></button>' : ""}<button data-dismiss>${changed.length ? "Cancelar" : "Voltar ao texto"}</button></div>`;
    const ok = dialog.querySelector(".primary");
    const rows = [...dialog.querySelectorAll("[data-part]")].map((section) => {
      const key = section.dataset.part;
      const control = section.querySelector("input");
      const input = section.querySelector("textarea");
      const mode = section.querySelector("select");
      const detail = section.querySelector(".paperLabel small");
      const warning = section.querySelector("[role=status]");
      const previous = before(key);
      const tools = section.querySelector(".entryReview");
      let split = false,
        undoText,
        lastValue,
        lastMode,
        analysis;
      function inspect(value, join) {
        if (lastValue === value && lastMode === join) return;
        split = false;
        lastValue = value;
        lastMode = join;
        analysis = analyzeEntries(key, value, current, join);
        tools.replaceChildren();
        tools.hidden = true;
        function action(label, run) {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = label;
          button.onclick = run;
          tools.append(button);
          tools.hidden = false;
          return button;
        }
        if (analysis?.duplicates.length) {
          const info = document.createElement("p");
          info.textContent =
            analysis.duplicates.length === 1
              ? "Possível repetição"
              : "Possíveis repetições";
          tools.append(info);
          const duplicate = document.createElement("small");
          duplicate.textContent = analysis.duplicates.slice(0, 3).join(" · ");
          tools.append(duplicate);
          tools.hidden = false;
          if (analysis.reduced)
            action("Remover repetições", () => {
              undoText = input.value;
              input.value = analysis.reduced;
              collect();
              tools.querySelector("button")?.focus({ preventScroll: true });
            });
        }
        if (undoText)
          action("Desfazer remoção", () => {
            input.value = undoText;
            undoText = null;
            collect();
            input.focus({ preventScroll: true });
          });
        const items = analysis?.rows;
        if (!items) return;
        const label =
          items.length === 1
            ? "Organizar em uma ficha"
            : "Separar em " + items.length + " fichas";
        const preview = document.createElement("div");
        preview.className = "entryList";
        preview.hidden = true;
        const button = action(label, () => {
          split = !split;
          button.textContent = split ? "Manter como texto" : label;
          button.setAttribute("aria-pressed", String(split));
          preview.hidden = !split;
          if (split && !preview.childElementCount) {
            const note = document.createElement("p");
            note.textContent =
              "Confira como vai ficar. Para corrigir, edite o texto acima.";
            preview.append(note);
            for (const item of items) {
              const example = document.createElement("div");
              example.textContent = displayRecord(key, item);
              preview.append(example);
            }
          }
          collect();
        });
        button.setAttribute("aria-pressed", "false");
        tools.append(preview);
      }
      input.addEventListener("input", () => {
        undoText = null;
        lastValue = undefined;
      });
      mode?.addEventListener("input", () => {
        if (undoText) {
          input.value = undoText;
          undoText = null;
        }
        lastValue = undefined;
      });
      function updateRow() {
        const value = input.value.trim();
        const join = mode?.value === "append";
        inspect(value, join);
        const same =
          previous === value ||
          (join && analysis?.duplicates.length && !analysis.reduced) ||
          (join &&
            value &&
            ("\n" + previous + "\n").includes("\n" + value + "\n"));
        const tooLong =
          (key === "name" || key === "role") && value.length > 160;
        const enabled = control.checked;
        const hint = reviewItems({ [key]: value }).find((x) => x.key === key);
        const note = !value
          ? "Digite um texto ou desmarque este campo."
          : same
            ? "Esse texto já está no documento."
            : tooLong
              ? "Use até 160 caracteres."
              : hint?.msg || "";
        const invalidLink =
          key === "linkedin"
            ? !contactLink(value) || !isLinkedIn(contactLink(value))
            : key === "networks" &&
              value.split("\n").some((x) => x.trim() && !contactLink(x));
        const message =
          invalidLink && enabled && value
            ? "Confira o endereço antes de aceitar."
            : !enabled && value !== proposed[key].trim()
              ? "Marque o campo para usar sua edição."
              : note;
        if (warning.textContent !== message) warning.textContent = message;
        if (mode) mode.parentElement.hidden = !enabled;
        detail.textContent = !enabled
          ? previous
            ? "Manter o que já tenho"
            : "Deixar de fora"
          : !previous
            ? "Adicionar ao documento"
            : join
              ? "Acrescentar ao final"
              : "Substituir o atual";
        return {
          key,
          enabled,
          valid: !!value && !tooLong && !same && !invalidLink,
          value:
            split && analysis?.rows
              ? [...(join ? asRows(current, key) : []), ...analysis.rows]
              : join && key === "networks"
                ? mergeLinks(current[key], value)
                : join
                  ? current[key].trimEnd() + "\n" + value
                  : value,
        };
      }
      return updateRow;
    });
    function collect() {
      const fields = rows.map((read) => read()).filter((x) => x.enabled);
      const count = fields.length;
      ok.disabled = !count || fields.some((x) => !x.valid);
      ok.textContent = !count
        ? "Escolha os campos"
        : count === 1
          ? "Aceitar 1 campo"
          : "Aceitar " + count + " campos";
      return Object.fromEntries(fields.map((x) => [x.key, x.value]));
    }
    let approved = null;
    if (ok) {
      dialog.oninput = collect;
      dialog.onchange = collect;
      ok.onclick = () => {
        const patch = collect();
        if (ok.disabled) return;
        approved = patch;
        if (
          [...dialog.querySelectorAll("textarea[data-formatted]")].some(
            (input) => Object.hasOwn(patch, input.name),
          )
        )
          Object.defineProperty(approved, "formattedText", { value: true });
        dialog.close();
      };
      collect();
    }
    dialog.querySelector("[data-dismiss]").onclick = () => dialog.close();
    dialog.onclose = () => {
      dialog.remove();
      resolve(approved);
    };
    document.body.append(dialog);
    enhance(dialog, "[data-part] textarea[name]");
    dialog.showModal();
  });
}

function mergeLinks(previous, value) {
  const rows = previous.trimEnd().split("\n"),
    seen = new Set(rows.map(contactLink).filter(Boolean).map(linkId));
  for (const line of value.split("\n")) {
    const url = contactLink(line);
    if (!url || seen.has(linkId(url))) continue;
    seen.add(linkId(url));
    rows.push(line.trim());
  }
  return rows.join("\n");
}
