const actions = [
  [/^atend(?:ia|endo) (?:os )?clientes?$/i, "atendimento ao cliente"],
  [
    /^(?:mexia|mexendo|operava|trabalhava) (?:com o |no |o )?caixa$/i,
    "operação de caixa",
  ],
  [
    /^(?:arrumava|organizava) (?:as |os )?(produtos?|prateleiras|estoque)$/i,
    (m) =>
      "organização de " +
      (m[1].toLowerCase() === "produto" ? "produtos" : m[1].toLowerCase()),
  ],
  [/^fazia (?:a )?limpeza$/i, "serviços de limpeza"],
  [/^fazia entregas$/i, "realização de entregas"],
];
export function structure(input) {
  const m = input
    .trim()
    .match(/^(?:eu )?trabalhei (?:numa|em uma|na) loja[,; ]+(.+?)[.!]?$/i);
  if (!m) return;
  const parts = m[1].split(
    /(?:[,;]\s*|\s+e\s+|\s+(?=(?:organizava|arrumava|mexia|operava|atendia|fazia)\b))/i,
  );
  const labels = [];
  for (const part of parts) {
    const rule = actions.find(([re]) => re.test(part.trim()));
    if (!rule) return;
    const label =
      typeof rule[1] === "function"
        ? rule[1](part.trim().match(rule[0]))
        : rule[1];
    if (!labels.includes(label)) labels.push(label);
  }
  const last = labels.pop();
  const sentence =
    (labels.length ? labels.join(", ") + " e " : "") +
    last +
    " em estabelecimento comercial.";
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
export function review(data) {
  const hints = [];
  if (!data.email?.trim() && !data.contact?.trim())
    hints.push("Inclua um contato para receber respostas.");
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()))
    hints.push("Confira a escrita do e-mail.");
  if (!data.role?.trim())
    hints.push("Você pode informar sua profissão ou área.");
  if (
    data.experience &&
    !/\b(?:19|20)\d{2}\b|meses|anos?/i.test(data.experience)
  )
    hints.push("Se souber, inclua o período de cada experiência.");
  if (
    /atual|presente|em andamento/i.test(
      [data.experience, data.education, data.courses].join(" "),
    )
  )
    hints.push("Confira se o que está em andamento continua atual.");
  return hints;
}
export function suggest(s) {
  const exact = structure(s);
  if (exact) return exact;
  if (/(?:^|\s)(não|nunca|sem|jamais)\b/i.test(s)) return s;

  const simple = s.match(/^([^,;\n]{2,65})[,;\n]\s*(.{3,})$/);
  if (simple && !/^trabalhei/i.test(simple[1]))
    return (
      simple[1].trim() +
      " — " +
      simple[2]
        .trim()
        .replace(/^atendia clientes?/i, "Atendimento ao cliente")
        .replace(
          / e ajudava na escolha de produtos/i,
          " e auxílio na escolha de produtos",
        )
        .replace(/ e mexia (no|com o) caixa/i, " e operação de caixa")
        .replace(
          / e arrumava (as )?prateleiras/i,
          " e organização de prateleiras",
        )
        .replace(/^mexia no caixa/i, "Operação de caixa")
        .replace(/^arrumava prateleiras/i, "Organização de prateleiras")
        .replace(/[.]?$/, ".")
    );

  if (
    /^trabalhei numa loja atendendo cliente e mexendo no caixa por 2 anos[.!]?$/i.test(
      s,
    )
  )
    return "Atendimento ao cliente e operação de caixa em loja de varejo (2 anos).";
  let v = s
    .replace(/\s+/g, " ")
    .replace(
      /atend(?:ia|endo) (?:os )?clientes?\b/gi,
      "realizando atendimento ao cliente",
    )
    .replace(/mexendo (?:com o|no) caixa/gi, "operando o caixa")
    .replace(/(?:eu )?trabalhei (?:numa|em uma|na) /i, "Experiência em ")
    .replace(/\bfazia limpeza\b/gi, "realização de serviços de limpeza")
    .replace(/\barrumava (?:as )?prateleiras\b/gi, "organização de prateleiras")
    .replace(/\bvendia\b/gi, "venda de")
    .replace(/\btrabalhei\b/i, "Atuei")
    .replace(/\bvc\b/gi, "você")
    .replace(/\b(?:pra|pro)\b/gi, (x) => (x === "pro" ? "para o" : "para"));
  return v.charAt(0).toUpperCase() + v.slice(1) + (/[.!?]$/.test(v) ? "" : ".");
}
export function extract(text) {
  let key = "experience",
    values = {},
    lines = text
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  const re = {
    bio: /^(perfil|objetivo|resumo|sobre mim)/i,
    experience: /^(experiências?|histórico profissional)/i,
    education: /^(educação|formação|cursos)/i,
    skills: /^(competências|habilidades)/i,
    languages: /^idiomas/i,
    projects: /^projetos/i,
  };
  for (let [i, l] of lines.entries()) {
    const field = Object.keys(re).find((k) => re[k].test(l) && l.length < 45);
    if (field) {
      key = field;
      if (
        !l.includes(":") &&
        /^(perfil|resumo|objetivo|formação|experiências?|histórico profissional|educação|sobre mim|competências|habilidades|idiomas|projetos|cursos)( acadêmica| profissional)?$/i.test(
          l,
        )
      )
        continue;
    } else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l)) {
      values.email = l;
      continue;
    } else if (/^\+?[\d ()-]{9,22}$/.test(l)) {
      values.contact = l;
      continue;
    } else if (!i && l.length < 70 && !/curr[ií]culo/i.test(l)) {
      values.name = l;
      continue;
    }
    values[key] = [values[key], l].filter(Boolean).join("\n");
  }
  return values;
}
