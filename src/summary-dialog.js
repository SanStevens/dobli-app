import { summarySources, composeSummary } from "./summary.mjs";
import { paperCheck } from "./paper-check";
import { esc } from "./site";

export function reviewSummary({ data, goal, portfolio, hidden }) {
  const sources = summarySources(data, goal, portfolio ? hidden : []);
  const dialog = document.createElement("dialog");
  dialog.className = "review summaryDraft" + (portfolio ? " p" : "");
  dialog.setAttribute("aria-labelledby", "summaryTitle");
  const prompt =
    goal === "first"
      ? "O que quer aprender ou fazer?"
      : goal === "change"
        ? "Em que área quer trabalhar agora?"
        : "Como você se apresenta?";
  dialog.innerHTML = `<h2 id="summaryTitle" tabindex="-1">Montar meu resumo</h2>
    <div class="summaryPick">
      <label>${prompt}<textarea rows="2" id="summaryIntro" placeholder="Escreva uma frase do seu jeito"></textarea></label>
      ${
        sources.length
          ? `<p>Marque só o que quer incluir. A frase acima é opcional.</p>
        ${sources.map(({ key, label, text }, i) => paperCheck({ title: label, detail: text.length > 132 ? text.slice(0, 130) + "…" : text, value: String(i), name: key, coral: portfolio })).join("")}`
          : "<small>Preencha também suas habilidades ou seus estudos no documento para escolher trechos aqui.</small>"
      }
      <small>O Dobli usa só este aparelho. Você decide se aceita.</small>
    </div>
    <div class="summaryReview" hidden>
      ${data.bio?.trim() ? "<details><summary>Ver resumo atual</summary><p>" + esc(data.bio) + "</p></details>" : ""}
      <label>Minha sugestão<textarea rows="6" id="summaryText" readonly></textarea></label>
      <small id="summaryCount" role="status"></small>
      <p>${data.bio?.trim() ? "Ao aceitar, você substitui o resumo atual." : "Confira o texto antes de aceitar."}</p>
      ${portfolio ? "<small>O resumo fica independente. Se ocultar uma seção depois, revise também o resumo.</small>" : ""}
    </div>
    <div class="summaryActions">
      <button type="button" class="primary" data-summary="preview" disabled>Ver sugestão</button>
      <div class="row" hidden>
        <button type="button" class="primary" data-summary="accept">Aceitar</button>
        <button type="button" data-summary="edit">Editar</button>
      </div>
      <button type="button" data-summary="back" hidden>Escolher outros trechos</button>
      <button type="button" data-summary="cancel">Cancelar</button>
    </div>`;
  const $ = (s) => dialog.querySelector(s);
  const action = (k) => $('[data-summary="' + k + '"]');
  const text = $("#summaryText"),
    intro = $("#summaryIntro");
  const selected = () =>
    [...dialog.querySelectorAll("input:checked")].map(
      (input) => sources[Number(input.value)],
    );
  function refresh() {
    const count = selected().length;
    action("preview").disabled = !intro.value.trim() && !count;
    action("preview").textContent = count
      ? "Ver sugestão (" + count + ")"
      : "Ver sugestão";
    action("accept").disabled = !text.value.trim();
    $("#summaryCount").textContent =
      text.value.trim().length > 500
        ? "Seu resumo está longo. Você pode encurtá-lo em Editar."
        : "";
  }
  function review(on) {
    $(".summaryPick").hidden = on;
    $(".summaryReview").hidden = !on;
    $(".summaryActions .row").hidden = !on;
    action("preview").hidden = on;
    action("back").hidden = !on;
    action("cancel").textContent = on ? "Manter original" : "Cancelar";
    $("#summaryTitle").textContent = on
      ? "Confira seu resumo"
      : "Montar meu resumo";
    text.scrollTop = 0;
    dialog.scrollTop = 0;
    $("#summaryTitle").focus({ preventScroll: true });
    refresh();
  }
  return new Promise((resolve) => {
    let accepted;
    dialog.oninput = refresh;
    action("preview").onclick = () => {
      text.value = composeSummary(intro.value, selected());
      text.readOnly = true;
      action("edit").hidden = false;
      action("accept").textContent = "Aceitar";
      review(true);
    };
    action("edit").onclick = () => {
      text.readOnly = false;
      action("edit").hidden = true;
      action("accept").textContent = "Aceitar minha versão";
      action("back").hidden = true;
      text.focus();
      text.setSelectionRange(text.value.length, text.value.length);
    };
    action("back").onclick = () => review(false);
    action("accept").onclick = () => {
      if (!text.value.trim()) return;
      accepted = text.value.trim();
      dialog.close();
    };
    action("cancel").onclick = () => dialog.close();
    dialog.onclose = () => {
      dialog.remove();
      resolve(accepted);
    };
    document.body.append(dialog);
    dialog.showModal();
    $("#summaryTitle").focus();
  });
}
