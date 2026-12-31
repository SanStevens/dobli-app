import { fold, stamp } from "./policy.mjs";
import { cityOf, distance } from "./range.mjs";
import { concepts } from "../vacancy.mjs";
export const groups = {
  contract: ["Contratação", "CLT", "PJ", "Temporário", "Estágio", "Aprendiz"],
  experience: ["Experiência", "Primeiro emprego", "Júnior", "Pleno", "Sênior"],
  education: ["Escolaridade", "Fundamental", "Médio", "Técnico", "Superior"],
  shift: ["Jornada", "Integral", "Parcial", "Noturna", "Flexível"],
  inclusion: ["Inclusão", "PcD", "Afirmativa"],
  origin: ["Fonte", "Portais", "Empresas", "Recrutadores e posts"],
};
const patterns = {
  contract: [
    /\bclt\b/,
    /\bpj\b|pessoa juridica/,
    /temporari/,
    /estagi|internship/,
    /aprendiz/,
  ],
  experience: [
    /primeiro emprego|sem experiencia|nao exige experiencia/,
    /\b(junior|jr)\b/,
    /\b(pleno|pl)\b/,
    /\b(senior|sr)\b/,
  ],
  education: [
    /fundamental/,
    /ensino medio|nivel medio/,
    /tecnic[oa]/,
    /superior|graduacao|bacharel/,
  ],
  shift: [
    /integral|full ?time/,
    /parcial|meio periodo|part ?time/,
    /noturn|a noite/,
    /flexivel/,
  ],
  inclusion: [/\bpcd\b|pessoas? com deficiencia/, /afirmativ/],
};
export function refine(row, prefs) {
  const raw = [row.title, row.description, row.tags].filter(Boolean).join(" ");
  const s = fold(raw),
    unknown = [];
  for (const [k, list] of Object.entries(patterns)) {
    if (!prefs[k]) continue;
    const flags = list.map((re) => re.test(s));
    if (!flags.some(Boolean)) unknown.push(groups[k][0]);
    else if (!flags[prefs[k] - 1]) return;
  }
  if (prefs.min || prefs.max) {
    const salary = row.salary;
    if (!salary) unknown.push("Salário mensal");
    else if (
      (salary.max ?? Infinity) < (prefs.min || 0) ||
      (salary.min ?? 0) > (prefs.max || Infinity)
    )
      return;
  }
  if (unknown.length && prefs.strict) return;
  return unknown;
}
export function salaryText(s) {
  if (!s) return "";
  const fmt = (n) =>
    n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  if (s.min == null) return "Até " + fmt(s.max) + " por mês";
  if (s.max == null) return "A partir de " + fmt(s.min) + " por mês";
  return fmt(s.min) + (s.min === s.max ? "" : " a " + fmt(s.max)) + " por mês";
}
export function risk(r) {
  return /(?:pagar|pague|cobranca|taxa de inscricao|deposito antecipado|envie (?:seu |um )?pix|solicitamos pix|compra obrigatoria|senha bancaria)\b/.test(
    fold(r.title + " " + r.description),
  );
}
export function enrich(row, common, f) {
  const terms = [
    ...concepts([row.description, row.tags].filter(Boolean).join(" ")),
  ];
  const absent = terms.filter((t) => !common.has(t)).slice(0, 4);
  const level = !terms.length
    ? "Dados insuficientes para comparar"
    : absent.length === 0 && terms.length >= 2
      ? "Compatibilidade alta"
      : row.found.length
        ? "Compatibilidade parcial"
        : "Confira os requisitos";
  let km;
  if (f.country === "BR" && f.place && row.mode !== "remote") {
    const [place, region] = row.location.split(/\s*(?:·|,|\/|\s+-\s+)\s*/);
    const start = cityOf(f),
      end = cityOf({ place, region: region?.toUpperCase() });
    if (start && end) km = Math.round(distance(start, end));
  }
  return { ...row, absent, level, km, alert: risk(row) };
}
export function sequence(items, order, seen) {
  const recent = (a, b) => stamp(b.date) - stamp(a.date);
  const sorted = items.filter((x) => order !== "unseen" || !seen.has(x.url));
  if (order === "recent") sorted.sort(recent);
  if (order === "near")
    sorted.sort(
      (a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || recent(a, b),
    );
  if (order === "match")
    sorted.sort((a, b) => b.score - a.score || recent(a, b));
  if (order === "region")
    sorted.sort(
      (a, b) =>
        ["city", "near", "area", "remote", "unknown"].indexOf(a.group) -
        ["city", "near", "area", "remote", "unknown"].indexOf(b.group),
    );
  return sorted;
}
