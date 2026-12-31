// This directory is generated on the device. No remote logos, prefetch or tracking.
import { criteria } from "./policy.mjs";
import { countryName, regionName } from "./geography.mjs";

const languages = {
  pt: {
    locale: "pt-BR",
    hiring:
      '("vaga" OR "estamos contratando" OR "contratação imediata" OR "venha fazer parte da nossa equipe" OR "oportunidade")',
    jobs: '("vaga" OR "emprego")',
    public: '("processo seletivo" OR "concurso" OR "vagas")',
    local:
      '("estamos contratando" OR "nova unidade" OR "vagas abertas" OR "trabalhe conosco")',
    remote: "remoto",
    hybrid: "híbrido",
    onsite: "presencial",
  },
  en: {
    locale: "en",
    hiring: '("hiring" OR "job opening" OR "vacancy")',
    jobs: '("job" OR "careers")',
    public: '("government jobs" OR "public sector" OR "civil service")',
    local: '("we are hiring" OR "join our team")',
    remote: "remote",
    hybrid: "hybrid",
    onsite: "on-site",
  },
  es: {
    locale: "es",
    hiring: '("vacante" OR "contratando" OR "oportunidad")',
    jobs: '("empleo" OR "trabajo")',
    public: '("convocatoria pública" OR "empleo público")',
    local: '("estamos contratando" OR "únete al equipo")',
    remote: "remoto",
    hybrid: "híbrido",
    onsite: "presencial",
  },
};
const portals = {
  BR: "site:br.indeed.com OR site:infojobs.com.br OR site:catho.com.br OR site:vagas.com.br OR site:trabalhabrasil.com.br",
  PT: "site:pt.indeed.com OR site:net-empregos.com OR site:iefp.pt OR site:itjobs.pt",
  US: "site:indeed.com OR site:glassdoor.com OR site:ziprecruiter.com",
  CA: "site:jobbank.gc.ca OR site:ca.indeed.com OR site:workopolis.com",
  ES: "site:infojobs.net OR site:es.indeed.com OR site:empleate.gob.es",
};
const government = {
  BR: "site:gov.br OR site:edu.br",
  US: "site:usajobs.gov OR site:gov",
  PT: "site:bep.gov.pt OR site:gov.pt",
  CA: "site:canada.ca OR site:gc.ca",
  ES: "site:gob.es",
};
function context(filters, role) {
  const f = criteria(filters);
  if (!f.roles.includes(role)) throw Error("role");
  const country = f.country || "BR";
  const lang = ["BR", "PT", "AO", "CV", "MZ", "ST", "GW", "TL"].includes(
    country,
  )
    ? "pt"
    : "AR BO CL CO CR CU DO EC ES GT HN MX NI PA PE PR PY SV UY VE"
          .split(" ")
          .includes(country)
      ? "es"
      : "en";
  const words = languages[lang];
  const location = [
    f.place,
    regionName(f),
    countryName(country, words.locale),
  ].filter(Boolean);
  // Posts often spell out the state or only give "City/UF".
  const terms =
    country === "BR" && f.region
      ? [
          f.place && '"' + f.place + '"',
          '("' + regionName(f) + '" OR "' + f.region + '")',
          !f.place && '"Brasil"',
        ]
          .filter(Boolean)
          .join(" ")
      : location.map((t) => '"' + t + '"').join(" ");
  const query = (scope) =>
    ['"' + role + '"', scope, terms, words[f.mode]].filter(Boolean).join(" ");
  return { f, words, location, query, country };
}
function url(base, params) {
  return base + "?" + new URLSearchParams(params);
}
export function linkedInPosts(filters, role) {
  const { f, query, words } = context(filters, role);
  return url("https://www.linkedin.com/search/results/content/", {
    keywords: query(words.hiring),
    sortBy: '"date_posted"',
    ...([3, 15].includes(f.days)
      ? {}
      : {
          datePosted: JSON.stringify(
            { 1: "past-24h", 7: "past-week", 30: "past-month" }[f.days],
          ),
        }),
  });
}
export function moreSearches(filters, role) {
  const { f, words, location, query, country } = context(filters, role);
  const google = (scope) =>
    url("https://www.google.com/search", {
      q: query(scope),
      hl: "pt-BR",
      gl: country.toLowerCase(),
      tbs: "qdr:" + { 1: "d", 3: "d3", 7: "w", 15: "d15", 30: "m" }[f.days],
    });
  const boards =
    "site:jobs.lever.co OR site:job-boards.greenhouse.io OR site:jobs.ashbyhq.com";
  return [
    {
      group: "Posts e contratações",
      label: "Pesquisar posts pelo Google",
      detail: "Publicações abertas do LinkedIn que aparecem no Google.",
      url: google(
        "(site:linkedin.com/posts/ OR site:linkedin.com/feed/update/) " +
          words.hiring,
      ),
    },
    {
      label: "Ver quem está contratando",
      detail: "Anúncios locais e chamadas de empresas para formar equipes.",
      url: google(words.local),
    },
    {
      group: "Portais de emprego",
      label: "Ver vagas no LinkedIn",
      detail: "Anúncios da seção Vagas com os filtros escolhidos.",
      url: url("https://www.linkedin.com/jobs/search/", {
        keywords: role,
        location: location.join(", "),
        f_TPR: "r" + f.days * 86400,
        sortBy: "DD",
        ...(f.mode === "all"
          ? {}
          : { f_WT: { onsite: "1", remote: "2", hybrid: "3" }[f.mode] }),
      }),
    },
    {
      label: "Pesquisar em portais",
      detail:
        country === "BR"
          ? "Indeed, InfoJobs, Catho, Vagas e Trabalha Brasil."
          : country === "PT"
            ? "Indeed, Net-Empregos, IEFP e ITJobs."
            : "Sites de empregos e anúncios na região escolhida.",
      url: google(
        "(" +
          (portals[country] ||
            "site:indeed.com OR site:glassdoor.com OR site:jooble.org") +
          ") " +
          words.jobs,
      ),
    },
    {
      group: "Empresas e seleções",
      label: "Buscar em páginas de carreiras",
      detail:
        country === "BR"
          ? "Gupy, Sólides, Lever, Greenhouse e Ashby."
          : "Oportunidades em páginas de empresas no Lever, Greenhouse e Ashby.",
      url: google(
        "(" +
          (country === "BR" ? "site:gupy.io OR site:solides.com.br OR " : "") +
          boards +
          ")",
      ),
    },
    {
      label: "Buscar seleções públicas",
      detail:
        country === "BR"
          ? "Concursos e processos seletivos em órgãos públicos e universidades."
          : "Vagas públicas e chamadas para seleção. Confira o prazo e os requisitos.",
      url: google(
        (government[country] ? "(" + government[country] + ") " : "") +
          words.public,
      ),
    },
    ...(country === "BR"
      ? [
          {
            label: "Conhecer o Emprega Brasil",
            detail:
              "Serviço oficial do Sine. Acesse com sua conta e escolha os filtros no portal.",
            url: "https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/sistema-nacional-de-emprego-sine/portal-emprega-brasil",
          },
        ]
      : []),
  ];
}
