import { esc } from "./site";
import { design } from "./catalog";

const colors = {
  green: "Verde",
  peach: "Terracota",
  ink: "Tinta",
  ocean: "Oceano",
  wine: "Vinho",
};
const spacing = { normal: "Normal", compact: "Compacto", airy: "Amplo" };

function values(row) {
  const site = row.kind === "site";
  return {
    Nome: row.name,
    Estrutura: design(site, row.base_id, 1).name,
    Cor: colors[row.color],
    Fonte: row.font === "inter" ? "Inter" : "Lora",
    Espaço: spacing[row.density],
    ...(site ? { Animações: row.motion ? "Ativadas" : "Desativadas" } : {}),
  };
}

export function differences(row, previous) {
  const before = previous && values(previous);
  return Object.entries(values(row))
    .filter(([key, value]) => !before || before[key] !== value)
    .map(
      ([key, value]) =>
        `<div><dt>${esc(key)}</dt><dd>${before ? "<span>" + esc(before[key]) + " → </span>" : ""}${esc(value)}</dd></div>`,
    )
    .join("");
}

export function summary(row, previous) {
  const kind = row.kind === "site" ? "Portfólio" : "Currículo";
  return `<section class="editionSummary">
    <small>${kind} · ${previous ? "Versão " + row.previous + " → " : "Novo modelo · "}versão ${row.previous + 1}</small>
    <h3>${esc(row.name)}</h3>
    <dl>${differences(row, previous)}</dl>
    <p>O modelo ficará disponível para quem atualizar o catálogo. Os documentos salvos mantêm a versão escolhida.</p>
  </section>`;
}
