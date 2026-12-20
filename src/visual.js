import aceno from "../assets/poses/aceno.webp";
import ola from "../assets/poses/ola.webp";
import escrever from "../assets/poses/escrever.webp";
import mostrar from "../assets/poses/mostrar.webp";
import inicio from "../assets/poses/inicio.webp";
import guia from "../assets/poses/guia.webp";
import ler from "../assets/poses/ler.webp";
import caixa from "../assets/poses/caixa.webp";
import mala from "../assets/poses/mala.webp";
import festa from "../assets/poses/festa.webp";
import {
  House,
  FolderOpen,
  MessageCircleQuestion,
  ChevronRight,
  ArrowRight,
  ChevronDown,
  UserRound,
} from "lucide";
import { esc } from "./site";

const poses = {
  aceno,
  ola,
  escrever,
  mostrar,
  inicio,
  guia,
  ler,
  caixa,
  mala,
  festa,
};
export function pose(name) {
  return `<span aria-hidden="true" class="pose ${name}"><img alt="" src="${poses[name]}"></span>`;
}
export const introductions = ["ola", "escrever", "mostrar"];

const questions = [
  [
    "Como começar meu currículo?",
    "Toque em Gerar meu Currículo. Você pode escrever do seu jeito, responder tocando ou escolher um arquivo antigo. Confira cada sugestão antes de aceitar.",
  ],
  [
    "Como criar meu portfólio?",
    "Toque em Gerar meu Portfólio. Adicione trabalhos e fotos ou aproveite um currículo. Na prévia, toque em Escolher o que mostrar para revisar seus dados.",
  ],
  [
    "Como usar meu LinkedIn?",
    "Cole o endereço para incluir o link. Para aproveitar as experiências, escolha o PDF que você exportou do LinkedIn e confira o texto.",
  ],
  [
    "Onde está meu rascunho?",
    "Abra Meus documentos e escolha Currículos ou Portfólios. Confira se está no mesmo aparelho e perfil. Se moveu o documento para a lixeira, toque em Ver lixeira.",
  ],
  [
    "Como trocar de modelo?",
    "Na prévia, deslize a lista e toque em uma miniatura. Use Ampliar para ver melhor e Usar este modelo para avançar.",
  ],
  [
    "Como baixar ou enviar?",
    "Na última etapa, escolha baixar o PDF ou enviar no WhatsApp. Escolha o destino e confirme no seu aparelho. Se o navegador baixar o arquivo, anexe o PDF na conversa.",
  ],
  [
    "Quem vê meus dados?",
    "Os rascunhos ficam neste aparelho. Quem usa o mesmo perfil pode vê-los. Você escolhe se quer guardar cópias na nuvem. Antes de compartilhar, confira o que aparece no documento.",
  ],
  [
    "Como aumentar o texto ou reduzir o movimento?",
    "Toque no perfil no início e abra Privacidade e preferências. Escolha as opções que facilitam sua leitura.",
  ],
];
export function help(svg) {
  return `<h1>Ajuda</h1><div class="speechRow">${pose("inicio")}<div class="panel">Escolha uma dúvida. Vou te guiar.</div></div><section class="faq">${questions.map(([q, a]) => `<details><summary>${q}${svg(ChevronDown)}</summary><p>${a}</p></details>`).join("")}</section>`;
}
export function tabs(active, svg) {
  return `<nav class="tabs" aria-label="Navegação principal">${[
    ["home", "Início", House],
    ["documents", "Meus documentos", FolderOpen],
    ["help", "Ajuda", MessageCircleQuestion],
  ]
    .map(
      ([id, name, icon]) =>
        `<button type="button" data-action="tab:${id}" ${id === active ? 'aria-current="page"' : ""}>${svg(icon)}${name}</button>`,
    )
    .join("")}</nav>`;
}

// The bar describes the saved editor step, never an invented completion percentage.
function lastDraft(items, svg) {
  const doc = items.reduce(
    (last, x) => (!last || x.updated > last.updated ? x : last),
    null,
  );
  if (!doc) return "";
  const step = ["export", "publish"].includes(doc.step)
    ? 4
    : doc.step === "models"
      ? 3
      : ["profile", "details", "social"].includes(doc.step)
        ? 2
        : 1;
  const kind = doc.portfolio ? "Portfólio" : "Currículo";
  const label = doc.label || doc.fields.role;
  return `<section class="resume"><h2>Último rascunho</h2>
    <button type="button" data-action="open:${esc(doc.id)}" class="${doc.portfolio ? "p" : ""}">
    <span><b>${kind}${label ? " · " + esc(label) : ""}</b>
    <small><progress value="${step}" max="4" aria-label="Etapa do rascunho"></progress>Etapa ${step} de 4</small></span>
    <strong>Editar ${svg(ChevronRight)}</strong></button></section>`;
}
export function landing({ profile, items }, logo, svg) {
  const name = profile?.fields.name?.trim().split(/\s+/)[0];
  return `<header><div>${logo}<small>Dobra, monta e mostra.</small></div>
    <button type="button" data-action="hub" class="accountIcon" aria-label="Meu perfil e preferências">
    <span>Olá${name ? ", " + esc(name) : ""}!<small>Meu Dobli</small></span>${svg(UserRound)}</button></header>
    <div class="homeTitle"><h1>O que vamos montar hoje?</h1><p>Escolhe um, eu te guio em poucos toques.</p></div>
    ${[
      [
        "cv",
        "Currículo",
        "Um currículo profissional em PDF, mesmo começando do zero ou de um antigo.",
        "caixa",
      ],
      [
        "portfolio",
        "Portfólio",
        "Um site bonito com seus trabalhos pra colar na bio e enviar pra clientes.",
        "mala",
      ],
    ]
      .map(
        ([key, title, text, art]) =>
          `<button type="button" class="hero ${key === "portfolio" ? "coral p" : ""}" data-action="${key}" aria-label="Gerar meu ${title}">
        <span class="heroCopy"><strong>Gerar meu ${title}</strong><small>${text}</small><span class="call">Começar ${svg(ArrowRight)}</span></span>
        ${pose(art)}
      </button>`,
      )
      .join("")}
    ${lastDraft(items, svg)}`;
}
export function finale(portfolio) {
  return `<div class="finale"><div class="celebration">${pose("festa")}
  ${Array.from({ length: 12 }, (_, i) => `<i aria-hidden="true" style="--turn:${i * 30}deg;--delay:${(i % 4) * 42}ms"></i>`).join("")}</div>
  <h1>Pronto para mostrar!</h1><p>${portfolio ? "Seu portfólio foi dobrado, montado e já está pronto para o mundo!" : "Seu currículo foi dobrado, montado e já está pronto para o mundo!"}</p></div>`;
}
