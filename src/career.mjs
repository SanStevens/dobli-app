// Suggestions are choices only. Never infer a job held or a qualification.
const topics = [
  [
    "Tecnologia",
    /software|programa(?:cao|dor)|desenvolved|informatica|sistemas de informacao|javascript|python|suporte de ti|tecnologia|banco de dados|front.end|back.end/,
    ["Programador", "Desenvolvedor", "Analista de sistemas", "Suporte de TI"],
  ],
  [
    "Beleza",
    /barbeir|manicure|unhas|esmaltacao|salao de beleza|cabeleireir|maquiagem|estetica/,
    ["Manicure", "Barbeiro", "Cabeleireiro", "Maquiador"],
  ],
  [
    "Saúde",
    /enferm|saude|farmac|medicin|hospital|fisioterap|odontol/,
    ["Enfermeiro", "Técnico de enfermagem", "Fisioterapeuta"],
  ],
  [
    "Comércio e Vendas",
    /vendas?|vended|loja|varejo|operacao de caixa|comercio|atendimento ao cliente|atendi no caixa/,
    ["Atendente de loja", "Vendedor", "Operador de caixa"],
  ],
  [
    "Criativo e Design",
    /design|ilustra|identidade visual|fotograf|audiovisual/,
    ["Designer", "Fotógrafo", "Ilustrador"],
  ],
  [
    "Serviços",
    /eletrici|eletric[ao]|manutencao|limpeza|servicos gerais|diarista/,
    ["Eletricista", "Auxiliar de serviços gerais", "Diarista"],
  ],
  [
    "Estudante",
    /estudante|cursando|em andamento|graduand[ao]|estagiari|aprendiz/,
    ["Estudante", "Estagiário", "Aprendiz"],
  ],
  [
    "Administração",
    /administra|gestao de pessoas|recursos humanos|departamento pessoal|recep[cç]|escritorio|relatorios/,
    ["Auxiliar administrativo", "Assistente administrativo", "Recepcionista"],
  ],
  [
    "Finanças e Contabilidade",
    /financ|contabil|contad[oa]|fiscal|tesouraria|auditoria/,
    ["Assistente financeiro", "Auxiliar contábil", "Auditor"],
  ],
  [
    "Pesquisa e Marketing",
    /pesquisa de mercado|pesquisador|marketing|pesquisa de campo|pesquisa de precos|midias sociais|coleta de dados/,
    ["Pesquisador de mercado", "Analista de marketing", "Pesquisador de campo"],
  ],
  [
    "Logística e Produção",
    /estoque|inventario|logistica|producao|expedicao|almoxarif|motorista|entregas/,
    [
      "Estoquista",
      "Auxiliar de produção",
      "Assistente de logística",
      "Motorista",
    ],
  ],
  [
    "Educação",
    /pedagog|professor|docencia|educador|lecion|aulas particulares/,
    ["Professor", "Educador", "Auxiliar de sala"],
  ],
  [
    "Engenharia e Construção",
    /engenharia (?!de software)|engenheiro (?!de software)|obra civil|construcao|pedreiro|arquitetura|edificacoes/,
    ["Engenheiro civil", "Pedreiro", "Arquiteto"],
  ],
  [
    "Alimentação",
    /restaurante|garcom|cozinh|gastronomia|confeit|alimentacao/,
    ["Cozinheiro", "Garçom", "Confeiteiro"],
  ],
  ["Direito", /advoga|direito|juridic/, ["Assistente jurídico", "Advogado"]],
];
export const baseRoles = [
  "Atendente de loja",
  "Manicure",
  "Barbeiro",
  "Eletricista",
  "Vendedor",
  "Auxiliar administrativo",
  "Estudante",
  "Desenvolvedor",
  "Designer",
  "Enfermeiro",
];
export const foldText = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
const areaFor = new Map(
  topics.flatMap(([name, , jobs]) => jobs.map((job) => [foldText(job), name])),
);
export const roleArea = (role) => areaFor.get(foldText(role));
export function optionsFor(data) {
  const texts = [
    data.role,
    data.experience,
    data.education,
    data.courses,
    data.bio,
    data.skills,
    data.projects,
    data.certificates,
  ].map(foldText);
  const weights = [48, 12, 10, 6, 5, 4, 3, 2];
  const ranked = topics
    .map(([area, pattern, roles]) => {
      const score = texts.reduce(
        (sum, t, i) => sum + (pattern.test(t) ? weights[i] : 0),
        0,
      );
      return {
        area,
        roles,
        score:
          score +
          (roleArea(data.role) === area ? 60 : 0) +
          (data.area === area ? 20 : 0),
      };
    })
    .sort((a, b) => b.score - a.score);
  const relevant = ranked.filter((x) => x.score);
  const preferred = [
    ...relevant.slice(0, 5).map((x) => x.roles[0]),
    ...relevant.slice(0, 1).map((x) => x.roles[1]),
  ];
  const roles = [
    ...new Set([...preferred, ...baseRoles, ...ranked.flatMap((x) => x.roles)]),
  ];
  const areas = [...new Set([...ranked.map((x) => x.area), "Outro"])];
  return { roles, areas, matches: relevant.map((x) => x.area) };
}
export const networkStarts = {
  Instagram: "https://instagram.com/",
  WhatsApp: "https://wa.me/55",
  TikTok: "https://www.tiktok.com/@",
  Site: "https://",
  GitHub: "https://github.com/",
  Behance: "https://www.behance.net/",
  YouTube: "https://www.youtube.com/@",
  Facebook: "https://www.facebook.com/",
  GitLab: "https://gitlab.com/",
  Dribbble: "https://dribbble.com/",
};
