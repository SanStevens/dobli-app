import { activityVocabulary } from "./writing.mjs";
import { summarySources, composeSummary } from "./summary.mjs";
import { levelText, parseLevel } from "./levels.mjs";
import { foldText } from "./career.mjs";

export const limit = 12000;
export const sectionNames = {
  required: "Requisitos",
  extra: "Diferenciais",
  tasks: "Atividades",
  other: "Outros pontos",
};
const sections = [
  [
    "skip",
    /^(beneficios|o que oferecemos|sobre (a empresa|nos)|quem somos|como se candidatar|informacoes adicionais|etapas do processo|salario|remuneracao|benefits|about us)\b/,
  ],
  [
    "extra",
    /^(diferencia(?:l|is)|desejave(?:l|is)|sera um diferencial|pontos extras|nice to have|preferred qualifications)\b/,
  ],
  [
    "required",
    /^(pre requisitos|requisitos(?: e qualificacoes)?|qualificacoes|obrigatorios?|o que buscamos|o que voce precisa|precisamos de|requirements|qualifications|must have)\b/,
  ],
  [
    "tasks",
    /^(responsabilidades(?: e atribuicoes)?|atividades|atribuicoes|funcoes|o que voce vai fazer|seu dia a dia|responsibilities)\b/,
  ],
  ["other", /^(descricao da vaga|sobre a vaga|vaga|cargo|job description)\b/],
];
const normalize = (v) =>
  foldText(v)
    .replace(/\.net\b/g, " dotnet ")
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim();
const terms = [
  ["Excel", "Microsoft Excel"],
  ["Word"],
  ["Power BI", "powerbi"],
  ["PowerPoint"],
  ["Pacote Office", "Microsoft Office"],
  ["Inglês", "english"],
  ["Espanhol"],
  ["Francês"],
  ["Libras"],
  ["Ensino médio"],
  ["Ensino superior", "graduação"],
  ["CNH", "habilitação"],
  ["Comunicação", "boa comunicação"],
  ["Trabalho em equipe"],
  ["Proatividade"],
  ["Liderança"],
  ["Organização"],
  ["Negociação"],
  [
    "Atendimento ao cliente",
    "atendimento ao público",
    "atender o público",
    "atendente de loja",
  ],
  ["Operação de caixa", "operador de caixa", "operadora de caixa"],
  ["Organização de estoque", "organizar estoque"],
  ["Controle de estoque"],
  ["Emissão de notas fiscais", "emitir nota fiscal"],
  ["Vendas", "vendedor", "vendedora"],
  ["Logística"],
  ["CRM"],
  ["ERP"],
  ["SAP"],
  ["Rotinas administrativas"],
  ["Contabilidade"],
  ["Manicure"],
  ["Pedicure"],
  ["Enfermagem"],
  ["Primeiros socorros"],
  ["Direito"],
  ["Administração"],
  ["Marketing digital"],
  ["JavaScript", "JS"],
  ["TypeScript"],
  ["Java"],
  ["Python"],
  ["SQL"],
  ["PostgreSQL", "postgres"],
  ["MySQL"],
  ["React", "reactjs"],
  ["Node.js", "nodejs"],
  ["Git"],
  ["HTML"],
  ["CSS"],
  ["C++"],
  ["C#"],
  [".NET"],
  ["Docker"],
  ["AWS"],
  ["Figma"],
  ["Photoshop"],
  ["Canva"],
  ["Kubernetes", "k8s"],
  ["Linux"],
  ["Selenium"],
  ["Angular"],
  ["Vue.js", "vuejs"],
  ["Flutter"],
  ["Scrum"],
  ["Kanban"],
  ["Google Sheets", "Google Planilhas"],
  ["Adobe Illustrator", "Illustrator"],
  ["InDesign"],
  ["Edição de vídeos", "edição de vídeo"],
  ["SEO"],
  ["Tráfego pago"],
  ["Controle de qualidade"],
  ["Conciliação bancária"],
  ["Nota fiscal", "notas fiscais"],
  ["Gestão de pessoas"],
  ["Gestão de projetos"],
  ["Folha de pagamento"],
  ["Fluxo de caixa"],
  ["Contas a receber"],
  ["Contas a pagar"],
  ["Operação de caixa", "operar caixa"],
  ["Apoio nas operações de caixa", "auxiliar no caixa"],
  ["Comunicação", "comunicação clara"],
  [
    "Atendimento ao cliente",
    "atendimento aos clientes",
    "atendimento a clientes",
  ],
  ["AutoCAD"],
];
let vocabulary;
export function concepts(text, custom) {
  if (!vocabulary) {
    vocabulary = new Map();
    for (const [name, ...aliases] of [...activityVocabulary(), ...terms])
      for (const word of [name, ...aliases])
        vocabulary.set(normalize(word), name);
  }
  const words = normalize(text).split(" "),
    result = new Set();
  for (let i = 0; i < words.length; i++) {
    for (let j = Math.min(i + 9, words.length); j > i; j--) {
      const phrase = words.slice(i, j).join(" ");
      const match = vocabulary.get(phrase) || custom?.get(phrase);
      if (match) {
        result.add(match);
        i = j - 1;
        break;
      }
    }
  }
  return result;
}

function readAd(raw) {
  let kind = "other";
  const lines = [],
    seen = new Set();
  for (let line of raw
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(
      /\s+(?=(?:requisitos|atividades|responsabilidades|diferenciais|benefícios|qualificações|requirements|responsibilities)\s*:)/gi,
      "\n",
    )
    .split(/[\n;•▪]+|\.\s+(?=[A-ZÀ-Ú])/)) {
    line = line.replace(/^\s*[-–—*·\s]+/, "").trim();
    if (!line || /@|(?:\d[ .()-]*){9}/.test(line)) continue;
    const head = sections.find(([, rx]) => rx.test(normalize(line)));
    if (head) {
      kind = head[0];
      const end = line.indexOf(":");
      if (end >= 0 && end < 55) line = line.slice(end + 1).trim();
      else if (normalize(line).match(head[1])[0] === normalize(line)) continue;
    }
    const key = normalize(line);
    if (
      kind === "skip" ||
      !key ||
      seen.has(key) ||
      /^(enviar|envie|candidate se|acesse|inscreva se|contato|www)\b/.test(key)
    )
      continue;
    seen.add(key);
    const type = /\b(desejavel|diferencial|seria bom|opcional)\b/.test(key)
      ? "extra"
      : /\b(obrigatorio|exigimos|necessario|indispensavel)\b/.test(key)
        ? "required"
        : kind;
    lines.push({ kind: type, text: line });
  }
  return lines;
}
const uncertain =
  /\b(nao|sem|nunca|nem|pretendo|gostaria|quero|aprendendo|busco|interesse|desejo|estou aprendendo|no experience)\b/;
const qualifier =
  /\b(basic[oa]|intermediari[oa]|avancad[oa]|fluente|complet[oa]|concluid[oa]|cursando|obrigatori[oa]|anos?|meses|senior|pleno|certificad[oa]|cnh|experience|experiencia|advanced|fluent)\b/;
function sourcesFrom(data, goal, custom) {
  const selected = summarySources(data, goal);
  for (const [key, label] of [
    ["languages", "Idiomas"],
    ["certificates", "Certificados"],
    ["bio", "Resumo"],
    ["role", "Profissão ou área"],
  ])
    if (data[key]?.trim())
      selected.push({ key, label, text: data[key].trim() });
  const sources = [];
  for (const item of selected) {
    // Keep full sentences and job records together, including any restrictions.
    const rows = ["skills", "languages", "courses", "certificates"].includes(
      item.key,
    )
      ? item.text.split("\n")
      : [item.text];
    for (const value of rows) {
      const text = ["languages", "skills"].includes(item.key)
        ? levelText(value.trim())
        : value.trim();
      if (
        !text ||
        uncertain.test(normalize(text)) ||
        /@|https?:\/\/|(?:\d[ .()-]*){9}/i.test(text)
      )
        continue;
      const found = concepts(text);
      // An exact skill name can be specific to this CV. Do not cache it globally.
      if (!found.size && ["skills", "languages"].includes(item.key)) {
        const name = (parseLevel(value)?.title || value.trim()).replace(
          /\*/g,
          "",
        );
        const key = normalize(name);
        if (
          key.length >= 3 &&
          key.length <= 55 &&
          key.split(" ").length <= 6 &&
          /[a-z]/.test(key) &&
          !qualifier.test(key) &&
          !/[,;:<>]/.test(name)
        ) {
          if (!custom.has(key)) custom.set(key, name);
          found.add(custom.get(key));
        }
      }
      if (found.size) sources.push({ ...item, text, terms: found });
    }
  }
  return sources;
}
export function analyzeJob(raw, data, goal) {
  if (!raw?.trim() || raw.length > limit)
    throw new Error("Confira o tamanho do anúncio.");
  const custom = new Map(),
    sources = sourcesFrom(data, goal, custom),
    index = new Map();
  for (const source of sources)
    for (const term of source.terms) {
      if (!index.has(term)) index.set(term, []);
      index.get(term).push(source);
    }
  const topics = new Map(),
    lines = readAd(raw);
  for (const line of lines) {
    const key = normalize(line.text);
    if (uncertain.test(key)) continue;
    for (const term of concepts(line.text, custom)) {
      const existing = topics.get(term);
      const check = qualifier.test(key);
      if (existing) {
        if (
          (check && !existing.check) ||
          (line.kind === "required" && !existing.check)
        )
          existing.line = line;
        existing.check ||= check;
        continue;
      }
      topics.set(term, { term, line, check, sources: index.get(term) || [] });
    }
  }
  const matched = [],
    missing = [],
    picks = new Set();
  for (const topic of topics.values()) {
    if (!topic.sources.length) {
      missing.push(topic);
      continue;
    }
    matched.push(topic);
    for (const source of topic.sources)
      if (source.key !== "role" && source.key !== "bio") picks.add(source);
  }
  const count = (source) =>
    [...source.terms].filter((t) => topics.has(t)).length;
  return {
    lines,
    matched,
    missing,
    choices: [...picks].sort((a, b) => count(b) - count(a)),
  };
}
// Only selected CV excerpts and the person's own words may reach the editor.
export function draftForJob(intro, selected) {
  // Group related short fields once, keeping the level that belongs to each entry.
  const groups = new Map(),
    parts = [];
  for (const item of selected) {
    if (!["skills", "languages"].includes(item.key)) {
      parts.push(item);
      continue;
    }
    const prior = groups.get(item.key);
    if (prior) prior.text += ", " + item.text;
    else {
      const copy = { ...item };
      groups.set(item.key, copy);
      parts.push(copy);
    }
  }
  return composeSummary(intro, parts);
}
export function practicePrompt(topic, goal) {
  if (!topic)
    return "Que situação mostra como você resolveu um problema? Conte qual foi sua parte.";
  const term = topic.term;
  if (!topic.sources.length)
    return (
      "A vaga menciona “" +
      term +
      "”. Você já teve contato com isso? Se ainda não, explique o que gostaria de aprender."
    );
  return (
    "A vaga menciona “" +
    term +
    "”. Como você usou isso " +
    (goal === "first"
      ? "nos estudos ou em um projeto"
      : goal === "change"
        ? "em outra área"
        : "no dia a dia") +
    "? Conte um exemplo."
  );
}
export function practiceFeedback(answer) {
  const text = normalize(answer);
  if (uncertain.test(text))
    return "Mantenha a resposta honesta. Se quiser, conte uma experiência parecida e indique o que ainda está aprendendo.";
  if (
    !/\b(eu|fiz|atendi|organizei|resolvi|participei|ajudei|criei|usei|aprendi|desenvolvi|trabalhei)\b/.test(
      text,
    )
  )
    return "Qual foi a sua parte? Tente explicar com um verbo de ação e uma tarefa que você fez.";
  if (
    !/\b(resultado|consegui|assim|melhor|reduzi|evitei|aumentei|aprendi|permitiu|ajudou)\b/.test(
      text,
    )
  )
    return "O que mudou depois da sua ação? Vale citar algo que você aprendeu. Só use números se puder confirmá-los.";
  return "Agora experimente contar em voz alta. Confira se ficou claro qual era a situação, o que você fez e o resultado.";
}
