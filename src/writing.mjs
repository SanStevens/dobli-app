// A phrase is rewritten only when the entire list of activities is understood.
// The canonical labels also provide the choices in the guided editor.
const entries = [
  [
    "Atendimento ao cliente",
    "atendia cliente|atendia clientes|atendia os clientes|atendendo cliente|atendendo clientes|atendendo os clientes|atendi clientes|atendo clientes|atendia clintes|atendia clinetes|atendia os cliente|atendimento a clientes|atendimento de clientes",
  ],
  [
    "Operação de caixa",
    "ficava no caixa|mexia no caixa|mexia com o caixa|mexendo no caixa|mexendo com o caixa|operava o caixa|operava caixa|operando o caixa|trabalhava no caixa|trabalhei no caixa|operava no caixa|mexia no caxa|operação do caixa",
  ],
  [
    "Organização de estoque",
    "organizava estoque|organizava o estoque|arrumava estoque|arrumava o estoque|organizava estoqe|organização do estoque",
  ],
  ["Limpeza", "fazia limpeza|fazia a limpeza|trabalhava com limpeza"],
  ["Vendas", "vendia|fazia vendas|trabalhava com vendas"],
  ["Entregas", "fazia entregas|realizava entregas|trabalhava com entregas"],
  ["Manutenção", "fazia manutenção|trabalhava com manutenção"],
  ["Recepção", "trabalhava na recepção|atuava na recepção"],
  [
    "Organização de produtos",
    "organizava produto|organizava produtos|organizava os produtos|arrumava produto|arrumava produtos|arrumava os produtos|organizava produdos",
  ],
  [
    "Organização de prateleiras",
    "arrumava as prateleiras|arrumava prateleiras|organizava as prateleiras|organizava prateleiras",
  ],
  [
    "Reposição de mercadorias",
    "repunha mercadorias|repunha as mercadorias|fazia reposição de mercadorias",
  ],
  [
    "Conferência de mercadorias",
    "conferia mercadorias|conferia as mercadorias",
  ],
  [
    "Auxílio na escolha de produtos",
    "ajudava na escolha de produtos|ajudava clientes a escolher produtos",
  ],
  ["Venda de roupas", "vendia roupas|vendia roupa"],
  [
    "Atendimento por telefone",
    "atendia telefone|atendia o telefone|atendia ligações",
  ],
  [
    "Agendamento de horários",
    "marcava horarios|agendava horarios|fazia agendamentos",
  ],
  [
    "Organização de documentos",
    "organizava documentos|organizava os documentos|arrumava documentos",
  ],
  ["Preenchimento de planilhas", "preenchia planilhas|preenchia as planilhas"],
  ["Cadastro de clientes", "cadastrava clientes|fazia cadastro de clientes"],
  ["Emissão de notas fiscais", "emitia notas fiscais|emitia nota fiscal"],
  ["Cuidados com unhas", "fazia unhas|fazia unha"],
  ["Esmaltação", "pintava unhas|pintava as unhas|fazia esmaltação"],
  ["Corte de cabelo", "cortava cabelo|cortava cabelos|fazia cortes de cabelo"],
  ["Escova de cabelo", "fazia escova no cabelo|fazia escova nos cabelos"],
  ["Preparo de refeições", "preparava refeições|fazia comida|preparava comida"],
  ["Atendimento no balcão", "atendia no balcão|atendia no balcao"],
  ["Lavagem de louça", "lavava louça|lavava a louça|lavava pratos"],
  ["Auxílio na cozinha", "ajudava na cozinha|auxiliava na cozinha"],
  ["Preparo de lanches", "preparava lanches|fazia lanches"],
  [
    "Limpeza de casas",
    "limpava casas|fazia limpeza de casas|fazia faxina em casas",
  ],
  [
    "Limpeza de escritórios",
    "limpava escritórios|fazia limpeza de escritórios",
  ],
  ["Cuidados com crianças", "cuidava de crianças|cuidava de criança"],
  ["Cuidados com idosos", "cuidava de idosos|cuidava de pessoas idosas"],
  ["Instalações elétricas", "fazia instalações elétricas"],
  ["Pintura de paredes", "pintava paredes|pintava as paredes"],
  ["Separação de pedidos", "separava pedidos|separava os pedidos"],
  ["Embalagem de produtos", "embalava produtos|embalava os produtos"],
  ["Entrega de pedidos", "entregava pedidos|entregava os pedidos"],
  ["Carga e descarga", "fazia carga e descarga|carregava e descarregava"],
  ["Criação de sites", "criava sites|fazia sites|desenvolvia sites"],
  ["Edição de vídeos", "editava videos|fazia edição de vídeos"],
  ["Criação de logotipos", "criava logotipos|fazia logotipos"],
  ["Suporte técnico", "dava suporte técnico|prestava suporte técnico"],
  [
    "Gestão de redes sociais",
    "gerenciava redes sociais|administrava redes sociais",
  ],
  ["Preparo de aulas", "preparava aulas|preparava as aulas|planejava aulas"],
  ["Aulas particulares", "dava aulas particulares|dava aula particular"],
  ["Correção de atividades", "corrigia atividades|corrigia as atividades"],
  [
    "Auxílio nas tarefas escolares",
    "ajudava nas tarefas escolares|auxiliava nas tarefas escolares",
  ],
  [
    "Organização de materiais escolares",
    "organizava materiais escolares|organizava os materiais escolares",
  ],
  ["Assentamento de pisos", "assentava pisos|assentava piso|colocava piso"],
  ["Preparo de argamassa", "preparava argamassa|fazia argamassa"],
  ["Montagem de móveis", "montava móveis|fazia montagem de móveis"],
  [
    "Limpeza após obras",
    "fazia limpeza pós obra|fazia limpeza pós-obra|limpava depois da obra",
  ],
  [
    "Atendimento pelo WhatsApp",
    "atendia pelo whatsapp|atendia no whatsapp|respondia clientes pelo whatsapp",
  ],
  [
    "Design de sobrancelhas",
    "fazia design de sobrancelhas|fazia design de sobrancelha",
  ],
  [
    "Digitalização de documentos",
    "digitalizava documentos|escaneava documentos",
  ],
  ["Atendimento às mesas", "atendia mesas|atendia as mesas|servia mesas"],
  ["Cuidados com animais", "cuidava de animais|cuidava de pets"],
  ["Recebimento de mercadorias", "recebia mercadorias|recebia as mercadorias"],
  ["Edição de fotos", "editava fotos|fazia edição de fotos"],
  [
    "Agendamento de consultas",
    "marcava consultas|agendava consultas|fazia agendamento de consultas",
  ],
  ["Recepção de pacientes", "recebia pacientes|recepcionava pacientes"],
  [
    "Organização de prontuários",
    "organizava prontuários|organizava os prontuários",
  ],
  ["Confirmação de consultas", "confirmava consultas|confirmava as consultas"],
  [
    "Organização de materiais de atendimento",
    "organizava materiais de atendimento",
  ],
  ["Cadastro de pacientes", "cadastrava pacientes|fazia cadastro de pacientes"],
  ["Conferência de pagamentos", "conferia pagamentos|conferia os pagamentos"],
  [
    "Controle de despesas",
    "controlava despesas|controlava os gastos|fazia controle de despesas",
  ],
  [
    "Registro de despesas",
    "registrava despesas|anotava gastos|anotava os gastos",
  ],
  ["Conciliação bancária", "fazia conciliação bancária"],
  ["Emissão de boletos", "emitia boletos|gerava boletos"],
  [
    "Organização de comprovantes",
    "organizava comprovantes|organizava os comprovantes",
  ],
  [
    "Pesquisa de mercado",
    "fazia pesquisa de mercado|fazia pesquisas de mercado|realizava pesquisas de mercado",
  ],
  [
    "Pesquisa de preços",
    "pesquisava preços|fazia pesquisa de preços|fazia pesquisas de preços",
  ],
  ["Coleta de dados", "coletava dados|fazia coleta de dados"],
  [
    "Aplicação de questionários",
    "aplicava questionários|aplicava os questionários",
  ],
  ["Criação de conteúdo", "criava conteúdo|produzia conteúdo"],
  [
    "Publicação em redes sociais",
    "postava nas redes sociais|publicava nas redes sociais",
  ],
  [
    "Pesquisa de jurisprudência",
    "pesquisava jurisprudência|fazia pesquisa de jurisprudência",
  ],
  ["Consulta de processos", "consultava processos|fazia consulta de processos"],
  [
    "Controle de prazos processuais",
    "controlava prazos processuais|controlava os prazos processuais",
  ],
  ["Organização de documentos jurídicos", "organizava documentos jurídicos"],
  [
    "Protocolo de documentos",
    "protocolava documentos|protocolava os documentos",
  ],
  ["Elaboração de minutas", "elaborava minutas|fazia minutas"],
  [
    "Apresentação de seminários",
    "apresentava seminários|fazia apresentações de seminários",
  ],
  [
    "Participação em projetos escolares",
    "participava de projetos escolares|participei de projetos escolares",
  ],
  [
    "Participação em projetos de extensão",
    "participei de projetos de extensão|participava de projetos de extensão",
  ],
  ["Organização de eventos estudantis", "organizava eventos estudantis"],
  [
    "Preparação de apresentações",
    "preparava apresentações|montava apresentações|fazia apresentações",
  ],
  [
    "Pesquisa bibliográfica",
    "fazia pesquisa bibliográfica|fazia pesquisas bibliográficas",
  ],
  ["Criação de peças gráficas", "criava peças gráficas|fazia peças gráficas"],
  ["Criação de ilustrações", "criava ilustrações|fazia ilustrações"],
  ["Fotografia de produtos", "fotografava produtos|tirava fotos de produtos"],
  [
    "Diagramação de materiais",
    "diagramava materiais|fazia diagramação de materiais",
  ],
  [
    "Desenvolvimento de aplicativos",
    "criava aplicativos|desenvolvia aplicativos|fazia aplicativos",
  ],
  ["Testes de sistemas", "testava sistemas|fazia testes de sistemas"],
  [
    "Manutenção de computadores",
    "fazia manutenção de computadores|fazia manutenção em computadores",
  ],
  ["Instalação de programas", "instalava programas|instalava os programas"],
  [
    "Correção de erros em sistemas",
    "corrigia erros em sistemas|corrigia erros nos sistemas",
  ],
  [
    "Criação de relatórios",
    "criava relatórios|fazia relatórios|elaborava relatórios",
  ],
];
const key = (t) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const label = (i) => entries[i][0];
export const groups = [
  ["Mais usadas", 0, 1, 2, 3, 4, 5, 6, 7],
  ["Comércio e vendas", 0, 1, 4, 8, 9, 10, 11, 12, 13, 53],
  ["Beleza", 0, 15, 20, 21, 22, 23, 54],
  ["Escritório e recepção", 7, 14, 15, 16, 17, 18, 19, 55, 99],
  ["Alimentação", 24, 25, 26, 27, 28, 3, 56],
  ["Serviços e cuidados", 3, 29, 30, 31, 32, 6, 33, 34, 57],
  ["Estoque e entregas", 2, 5, 11, 35, 36, 37, 38, 58],
  ["Tecnologia", 39, 42, 94, 95, 96, 97, 98],
  ["Educação", 44, 45, 46, 47, 48, 31],
  ["Obras e manutenção", 49, 50, 51, 52, 33, 34, 6],
  ["Saúde", 60, 61, 62, 63, 64, 65, 14],
  ["Finanças e contabilidade", 66, 67, 68, 69, 70, 71, 19, 17],
  ["Pesquisa e marketing", 72, 73, 74, 75, 76, 77, 43, 99],
  ["Direito", 78, 79, 80, 81, 82, 83, 55],
  ["Estudos e projetos", 84, 85, 86, 87, 88, 89],
  ["Criativo e design", 40, 41, 59, 90, 91, 92, 93],
].map(([name, ...ids]) => ({ name, items: ids.map(label) }));
// Group choice is a navigation preference, never an assertion about the person.
const groupByArea = new Map([
  ["Administração", "Escritório e recepção"],
  ["Engenharia e Construção", "Obras e manutenção"],
  ["Serviços", "Serviços e cuidados"],
  ["Estudante", "Estudos e projetos"],
  ["Logística e Produção", "Estoque e entregas"],
]);
export function groupIndex(area) {
  const target = key(groupByArea.get(area) || area || "");
  return Math.max(
    0,
    groups.findIndex((group) => key(group.name) === target),
  );
}
const searchTerms = entries.map(([name, forms]) => [
  name,
  key(name + "|" + forms),
]);
export function findActivities(input) {
  const terms = key(input).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return searchTerms
    .filter(([, text]) => terms.every((term) => text.includes(term)))
    .map(([name]) => name);
}
const phrases = new Map();
for (const [name, forms] of entries) {
  for (const form of [name, ...forms.split("|")]) phrases.set(key(form), name);
}
const maxWords = Math.max(
  ...[...phrases.keys()].map((s) => s.split(" ").length),
);
const upper = (s) => s[0].toUpperCase() + s.slice(1);
const lower = (s) => s[0].toLowerCase() + s.slice(1);

// Longest phrase first, so "carga e descarga" stays together.
function activities(value) {
  const words = key(value)
    .replace(/[,;.\n]+/g, " , ")
    .trim()
    .split(/\s+/);
  const items = [];
  for (let i = 0; i < words.length;) {
    let match;
    for (let j = Math.min(i + maxWords, words.length); j > i; j--) {
      match = phrases.get(words.slice(i, j).join(" "));
      if (match) {
        i = j;
        break;
      }
    }
    if (!match) return;
    if (!items.includes(match)) items.push(match);
    if (i === words.length) return items;
    while (words[i] === ",") i++;
    if (words[i] === "e") i++;
    if (i === words.length) return;
  }
}
function options(place, items, period, store = false) {
  const names = items.map(lower);
  const last = names.pop();
  const line = upper((names.length ? names.join(", ") + " e " : "") + last);
  const head = [place, period].filter(Boolean).join(" · ");
  const sentence = store
    ? line +
      " em estabelecimento comercial" +
      (period ? " (" + period + ")" : "") +
      "."
    : [head, line + "."].filter(Boolean).join("\n");
  const list = [head, ...items.map((x) => "• " + x)].filter(Boolean).join("\n");
  return { sentence, list: items.length > 1 ? list : undefined };
}
export function guided(place, items, period) {
  if (!items.length) return;
  const original = [place, items.join(", "), period]
    .filter(Boolean)
    .join(" — ");
  return { original, ...options(place, items, period) };
}
const periodAtEnd =
  /(?:[ ,;]+)(?:(?:por|durante)\s+)?(\d{1,2}\s+(?:meses|mês|mes|anos?)(?:\s+e\s+\d{1,2}\s+(?:meses|mês|mes))?|(?:de\s+)?(?:19|20)\d{2}\s+(?:a|até|ate|-)\s+(?:19|20)\d{2})$/i;
const cautious =
  /(?:^|[^a-z])(?:nao|nunca|jamais|sem|nem|talvez|meu pai|minha mae|outra pessoa|quem|que|tambem queria|apenas|so|queria|gostaria|pretendo|quero|aprendendo|observava|acompanhava|ajudava a|as vezes|se|pouco|raramente)(?:$|[^a-z])/;
export function formats(input) {
  if (
    !input ||
    input.length > 1600 ||
    cautious.test(key(input)) ||
    /[!?@<>]/.test(input)
  )
    return;
  let rest = input
    .trim()
    .replace(/[.]+$/, "")
    .replace(/^(?:eu )/i, "")
    .replace(/[ \t]+/g, " ");
  let period = rest.match(periodAtEnd);
  if (period) rest = rest.slice(0, period.index).trimEnd();
  const direct = activities(rest);
  if (direct) return options("", direct, period?.[1]);
  const start = rest.match(
    /^(?:trabalhei|trabalhava|atuei) (?:numa?|em uma?|na|no|em) /i,
  );
  if (start) rest = rest.slice(start[0].length);
  // Only a recognized workplace may introduce a list of activities. Never
  // turn an arbitrary subject or an unknown prefix into a company name.
  const workplace =
    /^(?:loja(?: de roupas)?|mercado|supermercado|restaurante|padaria|lanchonete|salão(?: de beleza)?|salao(?: de beleza)?|barbearia|cozinha|hospital|consultório|consultorio|clínica|clinica|escritório|escritorio|fábrica|fabrica|empresa|escola|oficina|hotel|farmácia|farmacia|depósito|deposito|ateliê|obra|academia|colégio|colegio|cursinho|marcenaria|pet shop|pizzaria|papelaria|cafeteria|construtora|agência|agencia|condomínio|condominio|creche)(?=$|[ ,;\n])/i;
  const location = rest.match(workplace)?.[0];
  if (!location) return;
  let place = location;
  let tasks = activities(rest.slice(place.length).replace(/^[,;\s—]+/, ""));
  if (!tasks) {
    // Keep the spelling of a named workplace. Unclear free text stays intact.
    if (start) {
      const named = rest
        .slice(location.length)
        .match(
          /^ ((?:[A-ZÀ-ÖØ-Þ0-9][\p{L}\d'&-]*|exemplo)(?: [A-ZÀ-ÖØ-Þ0-9][\p{L}\d'&-]*){0,3}) (.+)$/u,
        );
      if (named) {
        const items = activities(named[2]);
        if (items)
          return options(
            upper(location) + " " + upper(named[1]),
            items,
            period?.[1],
          );
      }
    }
    const end = rest.search(/[,;\n]| — /);
    if (end <= location.length || end > 90) return;
    const suffix = rest.slice(location.length, end).trim();
    if (
      !/^(?:(?:d[aeo]s?|e|[A-ZÀ-ÖØ-Þ0-9][\p{L}\d'&-]*)(?: +|$)){1,7}$/u.test(
        suffix,
      )
    )
      return;
    place = rest.slice(0, end).trim();
    tasks = activities(rest.slice(end).replace(/^[,;\s—]+/, ""));
  }
  if (!tasks || !place) return;
  return options(upper(place), tasks, period?.[1], key(place) === "loja");
}
export function structure(input) {
  return formats(input)?.sentence;
}
export function suggest(input) {
  const s = input.trim();
  const known = structure(s);
  if (known) return known;
  if (!s || /[\n@<>]/.test(s) || cautious.test(key(s))) return s;
  return upper(s) + (/[.!?;:]$/.test(s) ? "" : ".");
}
