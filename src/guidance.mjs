import { layouts } from "./cv-design.mjs";
import { optionsFor, roleArea, foldText } from "./career.mjs";

export const goals = {
  first: "Primeiro emprego",
  change: "Mudar de área",
  practice: "Destacar experiência",
};
export const validGoal = (value) =>
  typeof value === "string" && Object.hasOwn(goals, value) ? value : "";

// All guidance stays separate from the text submitted to templates.
const areas = new Map(
  [
    // area, CV family, site, accent, skill, work sample
    [
      "Tecnologia",
      "Moderno e Limpo",
      6,
      "ocean",
      "Quais linguagens ou ferramentas você usa?",
      "Que problema seu projeto resolve e qual foi sua parte?",
    ],
    [
      "Beleza",
      "Portfólio Visual",
      0,
      "peach",
      "Quais técnicas e serviços você oferece?",
      "Qual trabalho mostra melhor o seu acabamento?",
    ],
    [
      "Saúde",
      "Simples e Seguro",
      1,
      "green",
      "Quais rotinas de cuidado você conhece?",
      "Que atividade de saúde pode descrever sem identificar pacientes?",
    ],
    [
      "Comércio e Vendas",
      "Profissional",
      3,
      "green",
      "Que tipos de atendimento você domina?",
      "Como você ajudou alguém a escolher um produto?",
    ],
    [
      "Criativo e Design",
      "Criativo",
      7,
      "wine",
      "Quais técnicas de criação você usa?",
      "O que pediram e como você chegou à solução visual?",
    ],
    [
      "Serviços",
      "Profissional",
      4,
      "green",
      "Quais serviços você sabe fazer?",
      "Que serviço mostra bem o antes e o depois?",
    ],
    [
      "Estudante",
      "Primeiro Emprego",
      8,
      "green",
      "O que já aprendeu na prática?",
      "Que trabalho de escola ou faculdade você quer mostrar?",
    ],
    [
      "Administração",
      "Profissional",
      1,
      "ink",
      "Que rotinas de escritório você conhece?",
      "Como você organizou uma tarefa ou processo?",
    ],
    [
      "Finanças e Contabilidade",
      "Simples e Seguro",
      1,
      "ink",
      "Que controles e planilhas você domina?",
      "Que análise pode explicar sem revelar dados privados?",
    ],
    [
      "Pesquisa e Marketing",
      "Moderno e Limpo",
      10,
      "wine",
      "Quais métodos de pesquisa ou divulgação você usa?",
      "Que pergunta orientou sua pesquisa ou campanha?",
    ],
    [
      "Logística e Produção",
      "Profissional",
      4,
      "ocean",
      "Com quais etapas de produção ou entrega você tem prática?",
      "Como você organizou o fluxo de materiais?",
    ],
    [
      "Educação",
      "Simples e Seguro",
      8,
      "green",
      "Quais temas ou métodos de ensino você conhece?",
      "Que atividade de aprendizagem pode mostrar sem expor alunos?",
    ],
    [
      "Engenharia e Construção",
      "Moderno e Limpo",
      10,
      "ocean",
      "Que técnicas ou ferramentas de obra você conhece?",
      "Em qual etapa do projeto você participou?",
    ],
    [
      "Alimentação",
      "Portfólio Visual",
      3,
      "peach",
      "Quais preparos e técnicas de cozinha você domina?",
      "Que prato ou serviço mostra sua especialidade?",
    ],
    [
      "Direito",
      "Elegante",
      1,
      "ink",
      "Com quais áreas ou rotinas jurídicas você tem familiaridade?",
      "Que produção jurídica pode mostrar sem revelar dados de clientes?",
    ],
  ].map(([area, cv, site, color, skill, project]) => [
    area,
    { cv, site, color, skill, project },
  ]),
);

const beautySkills = new Map([
  ["manicure", "Quais técnicas de cuidado e decoração de unhas você usa?"],
  ["barbeiro", "Que tipos de corte ou acabamento de barba você faz?"],
]);
export function guidance(data, goal) {
  const area = data.area || roleArea(data.role) || optionsFor(data).matches[0];
  const spec = areas.get(area);
  const first = goal === "first",
    change = goal === "change";
  const cv = first
    ? "Primeiro Emprego"
    : change
      ? "Moderno e Limpo"
      : spec?.cv || "Profissional";
  const gallery = Boolean(data.gallery?.length);
  const site = gallery
    ? area === "Criativo e Design"
      ? 7
      : 3
    : change
      ? 10
      : first
        ? 8
        : (spec?.site ?? 2);
  const siteCategory = gallery
    ? "Galeria"
    : change
      ? "Profissional"
      : first
        ? "Editorial"
        : area === "Tecnologia"
          ? "Interativo"
          : data.networks && !data.experience
            ? "Social"
            : null;
  const skill =
    (area === "Beleza" && beautySkills.get(foldText(data.role))) ||
    spec?.skill ||
    "O que você sabe fazer na prática?";
  const project =
    spec?.project || "Que trabalho você pode mostrar e qual foi sua parte?";
  const questions = first
    ? [
        ["education", "O que você estuda ou já estudou?"],
        [
          "projects",
          "Tem algum projeto de estudo ou voluntariado para mostrar?",
        ],
        ["skills", skill],
      ]
    : change
      ? [
          ["bio", "Para qual área você quer ir e por quê?"],
          ["skills", "Que habilidades você pode levar para a nova área?"],
          ["projects", project],
        ]
      : [
          [
            "experience",
            data.experience?.trim()
              ? "Qual foi sua contribuição nessa experiência?"
              : "Onde você trabalhou e o que fazia?",
          ],
          ["skills", skill],
          ["projects", project],
        ];
  return {
    area: spec ? area : "",
    cv,
    site,
    siteCategory,
    questions,
    project,
    color: spec?.color || "green",
  };
}

// Indexed by renderer layout, independent of editable names and catalog IDs.
const siteFeatures = [
  "Cabeçalho central com atalhos",
  "Nome em destaque e leitura linear",
  "Tipografia editorial e linhas duplas",
  "Galeria antes da apresentação",
  "Contato junto do perfil",
  "Navegação em janelas",
  "Atalho direto para trabalhos",
  "Perfil central e menu de seções",
  "Texto em estilo de caderno",
  "Apresentação em tela cheia",
  "Projetos que se abrem por toque",
  "Abas com visual de terminal",
  "Retrato em destaque",
  "Apresentação antes da galeria",
  "Galeria logo após o perfil",
  "Seções em sequência com menu",
  "Atalho para ver o currículo",
  "Abertura com dobradura",
  "Perfil em cartão com iniciais",
  "Capa com seta para o perfil",
  "Abertura visual e trabalhos em seguida",
  "Menu de atalhos na base",
  "Nome como assinatura no final",
  "Faixa de fotos ampliáveis",
  "Perfil separado da leitura principal",
  "Atalho para explorar projetos",
];
const headings = {
  line: "Seções sublinhadas",
  rule: "Linhas entre seções",
  dot: "Títulos com marcador",
  bar: "Faixas nos títulos",
  dots: "Habilidades em pontos",
  time: "Linha do tempo",
  label: "Divisórias finas",
  tag: "Títulos em etiquetas",
  stripe: "Títulos em faixas",
  grid: "Conteúdo em grade",
};
export function designFeature(item) {
  if (item.feature) return item.feature;
  if (item.layoutGroup) return layouts[item.layoutGroup];
  return item.portfolio
    ? siteFeatures[item.layout] || item.category
    : headings[item.print.style] || item.subcategory;
}
