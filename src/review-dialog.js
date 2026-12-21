import {
  createElement,
  ChevronRight,
  FileCheck2,
  ShieldCheck,
  ListChecks,
  Sparkles,
  Check,
} from "lucide";
import { esc } from "./site";
import { pose } from "./visual";

const icon = (i) => createElement(i).outerHTML;
const groups = [
  ["privacy", "Sua privacidade", ShieldCheck],
  ["check", "Vale conferir", ListChecks],
  ["idea", "Ideias opcionais", Sparkles],
];

function layoutReport(pdf) {
  if (!pdf) return "";
  if (pdf.error)
    return '<p class="printCheck">Não consegui conferir o PDF agora. Tente de novo antes de enviar.</p>';
  return `<section class="printCheck"><b>${icon(FileCheck2)}${pdf.pages} ${pdf.pages === 1 ? "página" : "páginas"}${pdf.warnings.length ? " · Revisar A4" : " A4"}</b>
    ${pdf.warnings.length ? pdf.warnings.map((msg) => "<small>" + esc(msg) + "</small>").join("") : "<small>Nenhuma sobreposição ou quebra de margem detectada no texto.</small>"}
    <small>Confira também as imagens na prévia.</small></section>`;
}

export function openReview(report, data, pdf, step, portfolio) {
  const { items, count, ideas } = report;
  const d = document.createElement("dialog");
  d.className = "review dataGuide documentReview" + (portfolio ? " p" : "");
  d.setAttribute("aria-labelledby", "guideTitle");
  const total = count + (pdf?.error ? 1 : pdf?.warnings?.length || 0);
  const heading = total
    ? total + (total === 1 ? " ponto para conferir" : " pontos para conferir")
    : "Sem alertas nos dados conferidos";
  const instruction = count
    ? "Toque em um aviso para revisar."
    : total
      ? "Veja a conferência do PDF abaixo."
      : ideas
        ? "Veja o que ainda pode melhorar."
        : "Faça uma última leitura antes de enviar.";
  const cards = groups
    .map(([kind, title, glyph]) => {
      const list = items
        .map((tip, i) =>
          tip.kind === kind
            ? `<button data-tip="${i}" data-key="${tip.key}"><span><b>${esc(tip.label)}${tip.index >= 0 ? " · ficha " + (tip.index + 1) : ""}</b>${esc(tip.msg)}<small>${esc(tip.action)}</small></span>${icon(ChevronRight)}</button>`
            : "",
        )
        .join("");
      return list
        ? `<section class="reviewGroup ${kind}"><h3>${icon(glyph)}${title}</h3>${list}</section>`
        : "";
    })
    .join("");
  const close =
    step === "models"
      ? "Voltar à prévia"
      : step === "export"
        ? "Voltar para enviar"
        : "Concluir revisão";
  d.innerHTML = `<div class="reviewBody">
    <h2 id="guideTitle" tabindex="-1">Revisão do Dobli</h2>
    <div class="reviewLead">${pose("ler")}<span><b>${heading}</b><small>${instruction}</small></span></div>
    ${layoutReport(pdf)}${cards}
    <small class="reviewNote">Revisão feita neste aparelho. Nenhuma alteração é automática.</small>
    </div>
    <div class="reviewFoot"><button class="primary" data-close>${close}</button></div>`;
  return new Promise((resolve) => {
    const finish = (value) => {
      d.close();
      d.remove();
      resolve(value);
    };
    const body = d.querySelector(".reviewBody");
    const footer = d.querySelector(".reviewFoot");
    const title = body.querySelector("h2");
    const back = () => {
      d.querySelector(".reviewCompare")?.remove();
      body.hidden = footer.hidden = false;
      d.setAttribute("aria-labelledby", "guideTitle");
      lastButton?.focus({ preventScroll: true });
    };
    let lastButton;
    function compare(tip) {
      const pane = document.createElement("div");
      pane.className = "reviewCompare";
      pane.innerHTML = `<div class="reviewBody">
        <h2 id="compareTitle" tabindex="-1">Conferir repetição</h2>
        <p>${esc(tip.label)} · Confira se os itens são iguais antes de aceitar.</p>
        <section><b>Como está</b><p>${esc(data[tip.key])}</p></section>
        <section class="reviewResult"><b>Minha sugestão</b><p>${esc(tip.proposal.text)}</p></section>
        <small>Ao aceitar, só este campo muda. Você pode desfazer.</small>
      </div><div class="reviewFoot"><div class="row"><button class="primary" data-accept>${icon(Check)}Aceitar</button><button data-edit>Editar</button></div><button data-keep>Manter original</button></div>`;
      body.hidden = footer.hidden = true;
      d.append(pane);
      d.setAttribute("aria-labelledby", "compareTitle");
      pane.querySelector("h2").focus();
      pane.querySelector("[data-accept]").onclick = () =>
        finish({ tip, apply: true });
      pane.querySelector("[data-edit]").onclick = () => finish({ tip });
      pane.querySelector("[data-keep]").onclick = back;
    }
    body.onclick = (e) => {
      const b = e.target.closest("[data-tip]");
      if (!b) return;
      lastButton = b;
      const tip = items[b.dataset.tip];
      if (tip.proposal) compare(tip);
      else finish({ tip });
    };
    d.querySelector("[data-close]").onclick = () => finish();
    d.oncancel = (e) => {
      if (body.hidden) {
        e.preventDefault();
        back();
      }
    };
    d.onclose = () => {
      d.remove();
      resolve();
    };
    document.body.append(d);
    d.showModal();
    title.focus({ preventScroll: true });
  });
}
