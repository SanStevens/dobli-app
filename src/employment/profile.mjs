import { optionsFor } from "../career.mjs";
import { concepts } from "../vacancy.mjs";
import { fold, validTerm, stamp } from "./policy.mjs";

const fields = [
  "role",
  "experience",
  "skills",
  "education",
  "projects",
  "courses",
  "certificates",
  "bio",
  "languages",
];
export function ready(data) {
  return !!data?.name?.trim() && fields.some((k) => data[k]?.trim());
}
const occupations = [
  [
    /atendia cliente|atendimento ao cliente|atendente|balconista/,
    ["Atendente", "Auxiliar de atendimento", "Recepcionista"],
  ],
  [
    /operacao de caixa|operava o caixa|operador[a]? de caixa/,
    ["Operador de caixa", "Frente de caixa"],
  ],
  [
    /estoque|mercadorias|logistic|expedicao/,
    ["Estoquista", "Auxiliar de logística", "Repositor"],
  ],
  [
    /javascript|typescript|react|front end|frontend/,
    ["Desenvolvedor front-end", "Desenvolvedor React", "Frontend Engineer"],
  ],
  [
    /python|backend|back end|programador|desenvolved|engenharia de software/,
    ["Desenvolvedor", "Programador", "Software Engineer", "Software Developer"],
  ],
  [
    /sql|power bi|analise de dados/,
    ["Analista de dados", "Assistente de BI", "Data Analyst"],
  ],
  [
    /excel|administrativ|planilha|escritorio/,
    [
      "Auxiliar administrativo",
      "Assistente administrativo",
      "Auxiliar de escritório",
    ],
  ],
  [
    /pesquisa de mercado|coleta de dados/,
    ["Pesquisador de mercado", "Pesquisador de campo"],
  ],
  [
    /venda|comercial|vendedor/,
    [
      "Vendedor",
      "Consultor de vendas",
      "Consultor comercial",
      "Atendente de vendas",
      "Assistente comercial",
    ],
  ],
  [
    /financ|contabil|fiscal/,
    ["Assistente financeiro", "Auxiliar contábil", "Assistente fiscal"],
  ],
  [
    /advoga|juridic|direito/,
    ["Advogado", "Analista jurídico", "Advogado associado"],
  ],
  [/juridic|direito|advoga/, ["Assistente jurídico", "Auxiliar jurídico"]],
  [
    /marketing|midias sociais|redes sociais/,
    ["Assistente de marketing", "Social media"],
  ],
  [/professor|aulas|pedagog/, ["Auxiliar de sala", "Assistente pedagógico"]],
  [
    /manicure|unha|esmaltacao/,
    ["Manicure", "Nail designer", "Profissional de unhas"],
  ],
  [
    /motorista|entrega/,
    ["Motorista", "Condutor", "Motorista de entregas", "Entregador"],
  ],
  [/cozinha|restaurante/, ["Auxiliar de cozinha", "Cozinheiro"]],
  [
    /limpeza|servicos gerais/,
    ["Auxiliar de limpeza", "Auxiliar de serviços gerais"],
  ],
];
// Avoid turning a pasted signature into a query. Never infer a place from the CV.
export function revealsName(value, name) {
  const parts = fold(name)
    .split(" ")
    .filter(
      (x) => x.length > 1 && !["da", "de", "do", "dos", "das"].includes(x),
    );
  if (!parts.length) return false;
  const terms = new Set(fold(value).split(" "));
  return parts.length === 1
    ? terms.has(parts[0])
    : terms.has(parts[0]) && parts.slice(1).some((x) => terms.has(x));
}
export function related(value) {
  return [
    ...new Set(
      occupations
        .filter(([r]) => r.test(fold(value)))
        .flatMap(([, list]) => list),
    ),
  ]
    .filter((x) => fold(x) !== fold(value))
    .slice(0, 5);
}
export function jobProfile(data, goal) {
  const usable = {};
  for (const key of fields) {
    usable[key] = (data[key] || "")
      .split("\n")
      .filter(
        (v) =>
          !/\d{7}|\b(nao|sem|nunca|nem|pretendo|quero|gostaria)\b/.test(
            fold(v),
          ) && !/@|https?:/i.test(v),
      )
      .join("\n");
  }
  const ranked = optionsFor({ ...usable, area: data.area });
  const names = new Map();
  const add = (name, reason) => {
    const value = name?.trim();
    if (
      validTerm(value) &&
      !revealsName(value, data.name) &&
      !names.has(fold(value))
    )
      names.set(fold(value), { value, reason });
  };
  add(usable.role, "Profissão informada");
  if (goal === "first") {
    add("Jovem aprendiz", "Primeiro emprego");
    add("Estágio", "Primeiro emprego");
  }
  const common = new Set();
  for (const key of fields) {
    const text = fold(usable[key]);
    if (!text) continue;
    for (const label of concepts(usable[key])) common.add(label);
    for (const [pattern, values] of occupations)
      if (pattern.test(text))
        for (const value of values)
          add(
            value,
            {
              role: "Profissão",
              experience: "Experiência",
              skills: "Habilidades",
              education: "Formação",
              projects: "Projetos",
              courses: "Cursos",
              certificates: "Certificados",
              bio: "Resumo",
              languages: "Idiomas",
            }[key],
          );
  }
  if (ranked.matches.length)
    for (const role of ranked.roles.slice(
      0,
      Math.min(5, ranked.matches.length) + 1,
    ))
      add(role, "Área relacionada");
  return { options: [...names.values()].slice(0, 18), common };
}
export function orderResults(rows, profile, filters) {
  const seen = new Set();
  return rows
    .map((r) => {
      const found = [
        ...concepts(
          [r.title, r.description, r.tags]
            .filter(Boolean)
            .join(" ")
            .slice(0, 4000),
        ),
      ].filter((term) => profile.common.has(term));
      const exact = filters.roles.some((role) => fold(r.title) === fold(role));
      return {
        ...r,
        found,
        score: (exact ? 4 : 0) + Math.min(5, found.length),
      };
    })
    .sort((a, b) => b.score - a.score || stamp(b.date) - stamp(a.date))
    .filter((r) => {
      const id = r.url.split(/[?#]/)[0].replace(/\/$/, "");
      const other = r.company
        ? [r.title, r.company, r.location, r.date.slice(0, 10)]
            .map(fold)
            .join("|")
        : id;
      if (seen.has(id) || seen.has(other)) return false;
      seen.add(id);
      seen.add(other);
      return true;
    });
}
