// A phrase is rewritten only when the entire list of activities is understood.
// The canonical labels also provide the choices in the guided editor.
// Task label, accepted reports and equivalent action. Action verbs are output only.
const entries = [
  [
    "Atendimento ao cliente",
    "atendia cliente|atendia clientes|atendia os clientes|atendendo cliente|atendendo clientes|atendendo os clientes|atendi clientes|atendo clientes|atendia clintes|atendia clinetes|atendia os cliente|atendimento a clientes|atendimento de clientes|atendo cliente|atendo os clientes|atendi cliente|atendi os clientes|atendia o cliente|atendia aos clientes|atendia os clintes|fazia atendimento ao cliente|fazia atendimento aos clientes|atendia clientela",
    "Atender clientes",
  ],
  [
    "Operação de caixa",
    "ficava no caixa|mexia no caixa|mexia com o caixa|mexendo no caixa|mexendo com o caixa|operava o caixa|operava caixa|operando o caixa|trabalhava no caixa|trabalhei no caixa|operava no caixa|mexia no caxa|operação do caixa|opero o caixa|operei o caixa|mexi no caixa|trabalho no caixa|mexia no caicha|operava a caixa registradora",
    "Operar o caixa",
  ],
  [
    "Organização de estoque",
    "organizava estoque|organizava o estoque|arrumava estoque|arrumava o estoque|organizava estoqe|organização do estoque|organizo o estoque|organizei o estoque|organizei estoque|organizando o estoque|organizando estoque|organizava o estoqe|arrumava o estoq",
    "Organizar o estoque",
  ],
  [
    "Limpeza",
    "fazia limpeza|fazia a limpeza|trabalhava com limpeza",
    "Realizar a limpeza",
  ],
  ["Vendas", "vendia|fazia vendas|trabalhava com vendas", "Realizar vendas"],
  [
    "Entregas",
    "fazia entregas|realizava entregas|trabalhava com entregas",
    "Fazer entregas",
  ],
  [
    "Manutenção",
    "fazia manutenção|trabalhava com manutenção",
    "Realizar manutenção",
  ],
  [
    "Recepção",
    "trabalhava na recepção|atuava na recepção",
    "Atuar na recepção",
  ],
  [
    "Organização de produtos",
    "organizava produto|organizava produtos|organizava os produtos|arrumava produto|arrumava produtos|arrumava os produtos|organizava produdos|organizava os produto|organizava os produdos|organizei produtos|organizando produtos|organizo produtos|arrumando produtos",
    "Organizar produtos",
  ],
  [
    "Organização de prateleiras",
    "arrumava as prateleiras|arrumava prateleiras|organizava as prateleiras|organizava prateleiras|arrumei as prateleiras|organizando as prateleiras|organizo as prateleiras|arrumava prateleira",
    "Organizar prateleiras",
  ],
  [
    "Reposição de mercadorias",
    "repunha mercadorias|repunha as mercadorias|fazia reposição de mercadorias|repunha mercadoria|repunha a mercadoria|fazia reposição de mercadoria|repondo mercadorias|faço reposição de mercadorias",
    "Repor mercadorias",
  ],
  [
    "Conferência de mercadorias",
    "conferia mercadorias|conferia as mercadorias|conferia mercadoria|conferia a mercadoria|conferi mercadorias|conferindo mercadorias|confiro mercadorias",
    "Conferir mercadorias",
  ],
  [
    "Auxílio na escolha de produtos",
    "ajudava na escolha de produtos|ajudava clientes a escolher produtos",
    "Ajudar na escolha de produtos",
  ],
  ["Venda de roupas", "vendia roupas|vendia roupa", "Vender roupas"],
  [
    "Atendimento por telefone",
    "atendia telefone|atendia o telefone|atendia ligações",
    "Atender ligações",
  ],
  [
    "Agendamento de horários",
    "marcava horarios|agendava horarios|fazia agendamentos|marcava horário|agendava horário|marco horários|agendo horários",
    "Agendar horários",
  ],
  [
    "Organização de documentos",
    "organizava documentos|organizava os documentos|arrumava documentos|organizo documentos|organizei documentos|organizando documentos",
    "Organizar documentos",
  ],
  [
    "Preenchimento de planilhas",
    "preenchia planilhas|preenchia as planilhas|preenchia planilha|preencho planilhas",
    "Preencher planilhas",
  ],
  [
    "Cadastro de clientes",
    "cadastrava clientes|fazia cadastro de clientes",
    "Cadastrar clientes",
  ],
  [
    "Emissão de notas fiscais",
    "emitia notas fiscais|emitia nota fiscal",
    "Emitir notas fiscais",
  ],
  [
    "Cuidados com unhas",
    "fazia unhas|fazia unha|faço unhas|fazia as unhas|fazia as unhas das clientes",
    "Cuidar das unhas",
  ],
  [
    "Esmaltação",
    "pintava unhas|pintava as unhas|fazia esmaltação",
    "Fazer esmaltação",
  ],
  [
    "Corte de cabelo",
    "cortava cabelo|cortava cabelos|fazia cortes de cabelo|corto cabelo|cortava o cabelo|cortava o cabelo dos clientes",
    "Cortar cabelos",
  ],
  [
    "Escova de cabelo",
    "fazia escova no cabelo|fazia escova nos cabelos|fazia escova",
    "Fazer escova de cabelo",
  ],
  [
    "Preparo de refeições",
    "preparava refeições|fazia comida|preparava comida|cozinhava refeições|preparo refeições",
    "Preparar refeições",
  ],
  [
    "Atendimento no balcão",
    "atendia no balcão|atendia no balcao",
    "Atender no balcão",
  ],
  [
    "Lavagem de louça",
    "lavava louça|lavava a louça|lavava pratos",
    "Lavar louça",
  ],
  [
    "Auxílio na cozinha",
    "ajudava na cozinha|auxiliava na cozinha",
    "Auxiliar na cozinha",
  ],
  ["Preparo de lanches", "preparava lanches|fazia lanches", "Preparar lanches"],
  [
    "Limpeza de casas",
    "limpava casas|fazia limpeza de casas|fazia faxina em casas",
    "Limpar casas",
  ],
  [
    "Limpeza de escritórios",
    "limpava escritórios|fazia limpeza de escritórios",
    "Limpar escritórios",
  ],
  [
    "Cuidados com crianças",
    "cuidava de crianças|cuidava de criança",
    "Cuidar de crianças",
  ],
  [
    "Cuidados com idosos",
    "cuidava de idosos|cuidava de pessoas idosas",
    "Cuidar de idosos",
  ],
  [
    "Instalações elétricas",
    "fazia instalações elétricas",
    "Fazer instalações elétricas",
  ],
  [
    "Pintura de paredes",
    "pintava paredes|pintava as paredes",
    "Pintar paredes",
  ],
  [
    "Separação de pedidos",
    "separava pedidos|separava os pedidos|separava pedido|separei pedidos|separo pedidos",
    "Separar pedidos",
  ],
  [
    "Embalagem de produtos",
    "embalava produtos|embalava os produtos|embalava produto|embalo produtos",
    "Embalar produtos",
  ],
  [
    "Entrega de pedidos",
    "entregava pedidos|entregava os pedidos",
    "Entregar pedidos",
  ],
  [
    "Carga e descarga",
    "fazia carga e descarga|carregava e descarregava",
    "Realizar carga e descarga",
  ],
  [
    "Criação de sites",
    "criava sites|fazia sites|desenvolvia sites|crio sites|desenvolvo sites|desenvolvi sites|criei sites|fazia site|criava site",
    "Criar sites",
  ],
  [
    "Edição de vídeos",
    "editava videos|fazia edição de vídeos|editava vídeo|edito vídeos|editei vídeos",
    "Editar vídeos",
  ],
  [
    "Criação de logotipos",
    "criava logotipos|fazia logotipos",
    "Criar logotipos",
  ],
  [
    "Suporte técnico",
    "dava suporte técnico|prestava suporte técnico|prestava suporte tecnico|presto suporte técnico",
    "Prestar suporte técnico",
  ],
  [
    "Gestão de redes sociais",
    "gerenciava redes sociais|administrava redes sociais",
    "Gerenciar redes sociais",
  ],
  [
    "Preparo de aulas",
    "preparava aulas|preparava as aulas|planejava aulas",
    "Preparar aulas",
  ],
  [
    "Aulas particulares",
    "dava aulas particulares|dava aula particular",
    "Dar aulas particulares",
  ],
  [
    "Correção de atividades",
    "corrigia atividades|corrigia as atividades",
    "Corrigir atividades",
  ],
  [
    "Auxílio nas tarefas escolares",
    "ajudava nas tarefas escolares|auxiliava nas tarefas escolares",
    "Auxiliar nas tarefas escolares",
  ],
  [
    "Organização de materiais escolares",
    "organizava materiais escolares|organizava os materiais escolares",
    "Organizar materiais escolares",
  ],
  [
    "Assentamento de pisos",
    "assentava pisos|assentava piso|colocava piso",
    "Assentar pisos",
  ],
  [
    "Preparo de argamassa",
    "preparava argamassa|fazia argamassa",
    "Preparar argamassa",
  ],
  [
    "Montagem de móveis",
    "montava móveis|fazia montagem de móveis",
    "Montar móveis",
  ],
  [
    "Limpeza após obras",
    "fazia limpeza pós obra|fazia limpeza pós-obra|limpava depois da obra",
    "Realizar limpeza após obras",
  ],
  [
    "Atendimento pelo WhatsApp",
    "atendia pelo whatsapp|atendia no whatsapp|respondia clientes pelo whatsapp|atendia no zap|atendia pelo zap|atendia clientes pelo whatsapp|atendia pelo whats|atendia pelo whats app",
    "Atender pelo WhatsApp",
  ],
  [
    "Design de sobrancelhas",
    "fazia design de sobrancelhas|fazia design de sobrancelha",
    "Fazer design de sobrancelhas",
  ],
  [
    "Digitalização de documentos",
    "digitalizava documentos|escaneava documentos",
    "Digitalizar documentos",
  ],
  [
    "Atendimento às mesas",
    "atendia mesas|atendia as mesas|servia mesas",
    "Atender às mesas",
  ],
  [
    "Cuidados com animais",
    "cuidava de animais|cuidava de pets",
    "Cuidar de animais",
  ],
  [
    "Recebimento de mercadorias",
    "recebia mercadorias|recebia as mercadorias|recebia mercadoria|recebia a mercadoria|recebendo mercadorias|recebendo mercadoria|recebo mercadorias|recebo mercadoria|recebi mercadorias|recebi mercadoria",
    "Receber mercadorias",
  ],
  ["Edição de fotos", "editava fotos|fazia edição de fotos", "Editar fotos"],
  [
    "Agendamento de consultas",
    "marcava consultas|agendava consultas|fazia agendamento de consultas|agendava consulta|marcava consulta|marco consultas",
    "Agendar consultas",
  ],
  [
    "Recepção de pacientes",
    "recebia pacientes|recepcionava pacientes",
    "Receber pacientes",
  ],
  [
    "Organização de prontuários",
    "organizava prontuários|organizava os prontuários",
    "Organizar prontuários",
  ],
  [
    "Confirmação de consultas",
    "confirmava consultas|confirmava as consultas",
    "Confirmar consultas",
  ],
  [
    "Organização de materiais de atendimento",
    "organizava materiais de atendimento",
    "Organizar materiais de atendimento",
  ],
  [
    "Cadastro de pacientes",
    "cadastrava pacientes|fazia cadastro de pacientes",
    "Cadastrar pacientes",
  ],
  [
    "Conferência de pagamentos",
    "conferia pagamentos|conferia os pagamentos",
    "Conferir pagamentos",
  ],
  [
    "Controle de despesas",
    "controlava despesas|controlava os gastos|fazia controle de despesas",
    "Controlar despesas",
  ],
  [
    "Registro de despesas",
    "registrava despesas|anotava gastos|anotava os gastos",
    "Registrar despesas",
  ],
  [
    "Conciliação bancária",
    "fazia conciliação bancária",
    "Fazer conciliação bancária",
  ],
  ["Emissão de boletos", "emitia boletos|gerava boletos", "Emitir boletos"],
  [
    "Organização de comprovantes",
    "organizava comprovantes|organizava os comprovantes",
    "Organizar comprovantes",
  ],
  [
    "Pesquisa de mercado",
    "fazia pesquisa de mercado|fazia pesquisas de mercado|realizava pesquisas de mercado",
    "Realizar pesquisas de mercado",
  ],
  [
    "Pesquisa de preços",
    "pesquisava preços|fazia pesquisa de preços|fazia pesquisas de preços",
    "Pesquisar preços",
  ],
  [
    "Coleta de dados",
    "coletava dados|fazia coleta de dados|coletei dados|coleto dados",
    "Coletar dados",
  ],
  [
    "Aplicação de questionários",
    "aplicava questionários|aplicava os questionários",
    "Aplicar questionários",
  ],
  [
    "Criação de conteúdo",
    "criava conteúdo|produzia conteúdo",
    "Criar conteúdo",
  ],
  [
    "Publicação em redes sociais",
    "postava nas redes sociais|publicava nas redes sociais",
    "Publicar em redes sociais",
  ],
  [
    "Pesquisa de jurisprudência",
    "pesquisava jurisprudência|fazia pesquisa de jurisprudência",
    "Pesquisar jurisprudência",
  ],
  [
    "Consulta de processos",
    "consultava processos|fazia consulta de processos",
    "Consultar processos",
  ],
  [
    "Controle de prazos processuais",
    "controlava prazos processuais|controlava os prazos processuais",
    "Controlar prazos processuais",
  ],
  [
    "Organização de documentos jurídicos",
    "organizava documentos jurídicos",
    "Organizar documentos jurídicos",
  ],
  [
    "Protocolo de documentos",
    "protocolava documentos|protocolava os documentos",
    "Protocolar documentos",
  ],
  [
    "Elaboração de minutas",
    "elaborava minutas|fazia minutas",
    "Elaborar minutas",
  ],
  [
    "Apresentação de seminários",
    "apresentava seminários|fazia apresentações de seminários",
    "Apresentar seminários",
  ],
  [
    "Participação em projetos escolares",
    "participava de projetos escolares|participei de projetos escolares",
    "Participar de projetos escolares",
  ],
  [
    "Participação em projetos de extensão",
    "participei de projetos de extensão|participava de projetos de extensão",
    "Participar de projetos de extensão",
  ],
  [
    "Organização de eventos estudantis",
    "organizava eventos estudantis",
    "Organizar eventos estudantis",
  ],
  [
    "Preparação de apresentações",
    "preparava apresentações|montava apresentações|fazia apresentações",
    "Preparar apresentações",
  ],
  [
    "Pesquisa bibliográfica",
    "fazia pesquisa bibliográfica|fazia pesquisas bibliográficas",
    "Fazer pesquisa bibliográfica",
  ],
  [
    "Criação de peças gráficas",
    "criava peças gráficas|fazia peças gráficas",
    "Criar peças gráficas",
  ],
  [
    "Criação de ilustrações",
    "criava ilustrações|fazia ilustrações",
    "Criar ilustrações",
  ],
  [
    "Fotografia de produtos",
    "fotografava produtos|tirava fotos de produtos",
    "Fotografar produtos",
  ],
  [
    "Diagramação de materiais",
    "diagramava materiais|fazia diagramação de materiais",
    "Diagramar materiais",
  ],
  [
    "Desenvolvimento de aplicativos",
    "criava aplicativos|desenvolvia aplicativos|fazia aplicativos|desenvolvo aplicativos|desenvolvi aplicativos|desenvolvia apps",
    "Desenvolver aplicativos",
  ],
  [
    "Testes de sistemas",
    "testava sistemas|fazia testes de sistemas",
    "Testar sistemas",
  ],
  [
    "Manutenção de computadores",
    "fazia manutenção de computadores|fazia manutenção em computadores",
    "Realizar manutenção de computadores",
  ],
  [
    "Instalação de programas",
    "instalava programas|instalava os programas",
    "Instalar programas",
  ],
  [
    "Correção de erros em sistemas",
    "corrigia erros em sistemas|corrigia erros nos sistemas",
    "Corrigir erros em sistemas",
  ],
  [
    "Criação de relatórios",
    "criava relatórios|fazia relatórios|elaborava relatórios|fazia relatório|faço relatórios|elaborei relatórios",
    "Criar relatórios",
  ],
  [
    "Apoio nas operações de caixa",
    "ajudava no caixa|ajudei no caixa|ajudo no caixa|auxiliava no caixa|dava apoio no caixa|ajudando no caixa|ajudava no caxa|dava suporte no caixa",
    "Auxiliar nas operações de caixa",
  ],
  [
    "Orientação de clientes",
    "orientava clientes|orientava os clientes|orientando clientes|orientava cliente",
    "Orientar clientes",
  ],
  [
    "Aplicação de unhas em gel",
    "fazia unhas em gel|fazia unha em gel|aplicava unhas em gel",
    "Aplicar unhas em gel",
  ],
  [
    "Lavagem de cabelos",
    "lavava cabelo|lavava cabelos|lavava os cabelos",
    "Lavar cabelos",
  ],
  [
    "Arquivamento de documentos",
    "arquivava documentos|guardava documentos no arquivo|arquivei documentos",
    "Arquivar documentos",
  ],
  [
    "Resposta a e-mails",
    "respondia emails|respondia e-mails|respondia email|respondia e-mail",
    "Responder a e-mails",
  ],
  [
    "Anotação de pedidos",
    "anotava pedidos|anotava os pedidos|anotava pedido",
    "Anotar pedidos",
  ],
  [
    "Preparo de massas",
    "preparava massas|fazia massas|preparava a massa",
    "Preparar massas",
  ],
  [
    "Limpeza de ambientes",
    "limpava ambientes|fazia limpeza dos ambientes|limpava os ambientes",
    "Limpar ambientes",
  ],
  [
    "Organização de quartos",
    "arrumava quartos|arrumava os quartos|organizava quartos",
    "Organizar quartos",
  ],
  [
    "Contagem de estoque",
    "contava estoque|contava o estoque|fazia contagem de estoque",
    "Contar os itens do estoque",
  ],
  [
    "Expedição de pedidos",
    "despachava pedidos|despachava os pedidos|fazia expedição de pedidos",
    "Despachar pedidos",
  ],
  [
    "Suporte a usuários",
    "ajudava os usuários|dava suporte aos usuários|prestava suporte aos usuários",
    "Prestar suporte a usuários",
  ],
  [
    "Atualização de sites",
    "atualizava sites|atualizei sites|atualizava o site",
    "Atualizar sites",
  ],
  [
    "Apoio em sala de aula",
    "ajudava na sala de aula|dava apoio em sala de aula|ajudava em sala de aula",
    "Auxiliar em sala de aula",
  ],
  [
    "Acompanhamento da frequência escolar",
    "controlava a frequência dos alunos|acompanhava a frequência dos alunos",
    "Acompanhar a frequência escolar",
  ],
  [
    "Auxílio em obras",
    "ajudava em obras|ajudava na obra|auxiliava na obra",
    "Auxiliar em obras",
  ],
  [
    "Reparo de móveis",
    "consertava móveis|reparava móveis|fazia conserto de móveis",
    "Reparar móveis",
  ],
  [
    "Organização de agendas de consultas",
    "organizava a agenda de consultas|organizava agendas de consultas",
    "Organizar agendas de consultas",
  ],
  [
    "Agendamento de exames",
    "agendava exames|marcava exames|marcava os exames",
    "Agendar exames",
  ],
  [
    "Controle de contas a pagar",
    "controlava contas a pagar|controlava as contas a pagar",
    "Controlar contas a pagar",
  ],
  [
    "Registro de pagamentos",
    "registrava pagamentos|anotava os pagamentos|lançava pagamentos",
    "Registrar pagamentos",
  ],
  [
    "Pesquisa de satisfação",
    "fazia pesquisa de satisfação|fazia pesquisas de satisfação",
    "Realizar pesquisas de satisfação",
  ],
  [
    "Análise de dados",
    "analisava dados|analisei dados|analisava os dados",
    "Analisar dados",
  ],
  [
    "Acompanhamento de processos",
    "acompanhava processos|acompanhava os processos",
    "Acompanhar processos",
  ],
  [
    "Organização de contratos",
    "organizava contratos|organizava os contratos",
    "Organizar contratos",
  ],
  [
    "Participação em grupos de estudo",
    "participava de grupos de estudo|participei de grupos de estudo",
    "Participar de grupos de estudo",
  ],
  [
    "Produção de trabalhos acadêmicos",
    "fazia trabalhos acadêmicos|escrevia trabalhos acadêmicos",
    "Produzir trabalhos acadêmicos",
  ],
  [
    "Criação de artes para redes sociais",
    "criava artes para redes sociais|fazia artes para redes sociais",
    "Criar artes para redes sociais",
  ],
  [
    "Produção de vídeos",
    "produzia vídeos|produzi vídeos|fazia vídeos",
    "Produzir vídeos",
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
  ["Comércio e vendas", 0, 1, 4, 8, 9, 10, 11, 12, 13, 53, 100, 101],
  ["Beleza", 0, 15, 20, 21, 22, 23, 54, 102, 103],
  ["Escritório e recepção", 7, 14, 15, 16, 17, 18, 19, 55, 99, 104, 105],
  ["Alimentação", 24, 25, 26, 27, 28, 3, 56, 106, 107],
  ["Serviços e cuidados", 3, 29, 30, 31, 32, 6, 33, 34, 57, 108, 109],
  ["Estoque e entregas", 2, 5, 11, 35, 36, 37, 38, 58, 110, 111],
  ["Tecnologia", 39, 42, 94, 95, 96, 97, 98, 112, 113],
  ["Educação", 44, 45, 46, 47, 48, 31, 114, 115],
  ["Obras e manutenção", 49, 50, 51, 52, 33, 34, 6, 116, 117],
  ["Saúde", 60, 61, 62, 63, 64, 65, 14, 118, 119],
  ["Finanças e contabilidade", 66, 67, 68, 69, 70, 71, 19, 17, 120, 121],
  ["Pesquisa e marketing", 72, 73, 74, 75, 76, 77, 43, 99, 122, 123],
  ["Direito", 78, 79, 80, 81, 82, 83, 55, 124, 125],
  ["Estudos e projetos", 84, 85, 86, 87, 88, 89, 126, 127],
  ["Criativo e design", 40, 41, 59, 90, 91, 92, 93, 128, 129],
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
const searchTerms = entries.map(([name, forms, action]) => [
  name,
  key([name, forms, action].join("|")),
]);
export function findActivities(input) {
  const terms = key(input).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return searchTerms
    .filter(([, text]) => terms.every((term) => text.includes(term)))
    .map(([name]) => name);
}
const actionByName = new Map(entries.map(([name, , action]) => [name, action]));
const phrases = new Map();
for (const [name, forms] of entries) {
  for (const form of [name, ...forms.split("|")]) phrases.set(key(form), name);
}
// If only part of the report is recognizable, leave the entire report intact.
const activityStarts = new Set([...phrases.keys()].map((s) => s.split(" ")[0]));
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
    if (words[i] === "eu") i++;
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
    if (words[i] === "tambem") i++;
    if (i === words.length) return;
  }
}
function compose(place, items, period, store = false) {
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
function options(place, items, period, store = false) {
  const phrasing = compose(place, items, period, store);
  const actions = items.map((name) => actionByName.get(name));
  if (!actions.every(Boolean)) return phrasing;
  const other = compose(place, actions, period);
  return { ...phrasing, actions: other.sentence, actionList: other.list };
}
// Resolve from saved text, so undo/reopen need no extra draft fields.
// A manual edit must never be replaced by the format buttons.
export function wording(choices, current, request) {
  if (!choices) return;
  const list =
    !!choices.list &&
    (current === choices.list || current === choices.actionList);
  const action = current === choices.actions || current === choices.actionList;
  if (!current || (!list && !action && current !== choices.sentence)) return;
  const asList = request === "list" || (request !== "sentence" && list);
  const useActions = request === "other" ? !action : action;
  return choices[
    useActions
      ? asList
        ? "actionList"
        : "actions"
      : asList
        ? "list"
        : "sentence"
  ];
}
export function guided(place, items, period) {
  if (!items.length) return;
  const original = [place, items.join(", "), period]
    .filter(Boolean)
    .join(" — ");
  return { original, ...options(place, items, period) };
}
const duration =
  /\d{1,2} (?:meses|mês|mes|anos?)(?: e \d{1,2} (?:meses|mês|mes))?/.source;
const yearRange = /(?:de )?(?:19|20)\d{2} (?:a|até|ate|-) (?:19|20)\d{2}/
  .source;
const afterWorkplace = new RegExp(
  "^ (?:por |durante )(" + duration + ")(?:[,;:]? +|\\n)",
  "i",
);
const periodAtEnd = new RegExp(
  "[ ,;]+(?:(?:por|durante) )?(" + duration + "|" + yearRange + ")$",
  "i",
);
const durationFirst = new RegExp(
  "^(trabalhei|trabalhava|atuei|trabalho|atuo) (?:por |durante )?(" +
    duration +
    ") (?=(?:numa?|em|na|no) )",
  "i",
);
const zeroDuration = /\b0+ (?:mes|mês|ano)/i;
const cautious =
  /(?:^|[^a-z])(?:nao|nunca|jamais|sem|nem|talvez|outra pessoa|ele|ela|eles|elas|meu|minha|meus|minhas|colega|irmao|irma|gerente|patrao|nossa equipe|via|aprendi|aprendia|treinava|gostava|sonho|desejo|vou|quem|que|apenas|so|queria|gostaria|pretendo|quero|aprendendo|observava|ajudava a|as vezes|se|pouco|raramente)(?:$|[^a-z])/;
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
    .replace(/[ \t]+/g, " ")
    .replace(/^eu /i, "")
    .replace(/(?:^|\n)\s*[•–-]\s+/g, "\n")
    .trim();
  const suffix = rest.match(periodAtEnd);
  const prefix = rest.match(durationFirst);
  if (suffix && prefix) return;
  let period = suffix?.[1] || prefix?.[2];
  if (period) {
    const years = period.match(/\b(?:19|20)\d{2}\b/g);
    if (
      (years?.length === 2 && years[1] < years[0]) ||
      zeroDuration.test(period)
    )
      return;
    rest = suffix
      ? rest.slice(0, suffix.index).trimEnd()
      : rest.replace(durationFirst, "$1 ");
  }
  const direct = activities(rest);
  if (direct) return options("", direct, period);
  const start = rest.match(
    /^(?:trabalhei|trabalhava|atuei|trabalho|atuo) (?:numa?|em uma?|na|no|em) /i,
  );
  if (start) rest = rest.slice(start[0].length);
  // Only a recognized workplace may introduce a list of activities. Never
  // turn an arbitrary subject or an unknown prefix into a company name.
  const workplace =
    /^(?:loja(?: de (?:roupas|calçados|calcados|móveis|moveis|informática|informatica))?|mercado|supermercado|restaurante|padaria|lanchonete|salão(?: de beleza)?|salao(?: de beleza)?|barbearia|cozinha|hospital|consultório|consultorio|clínica|clinica|escritório|escritorio|fábrica|fabrica|empresa|escola|oficina|hotel|farmácia|farmacia|depósito|deposito|ateliê|obra|academia|colégio|colegio|cursinho|marcenaria|pet shop|pizzaria|papelaria|cafeteria|construtora|agência|agencia|condomínio|condominio|creche|centro de distribuição|centro de distribuicao|estúdio|estudio|imobiliária|imobiliaria|laboratório|laboratorio)(?=$|[ ,;.:\n])/i;
  const location = rest.match(workplace)?.[0];
  if (!location) return;
  let place = location;
  const afterPlace = (value) =>
    activities(
      value
        .replace(/^[,;.:\s—]+/, "")
        .replace(/^(?:e também |e tambem |e |onde )/i, ""),
    );
  const trailing = rest.slice(place.length);
  const middle = trailing.match(afterWorkplace);
  if (middle) {
    if (period || zeroDuration.test(middle[1])) return;
    period = middle[1];
  }
  let tasks = afterPlace(trailing.slice(middle?.[0].length || 0));
  if (!tasks) {
    // Keep the spelling of a named workplace. Unclear free text stays intact.
    // Preserve support for the sample in the guided walkthrough. Require
    // a separator for other names to avoid taking a subject as a company.
    const example =
      start && rest.slice(location.length).match(/^ exemplo (.+)$/i);
    if (example) {
      const items = activities(example[1]);
      if (items) return options(upper(location) + " Exemplo", items, period);
    }
    const end = rest.search(/[,;:\n]| — | (?:onde|eu) /i);
    if (end <= location.length || end > 90) return;
    const suffix = rest.slice(location.length, end).trim();
    if (
      key(suffix)
        .split(" ")
        .some((word) => activityStarts.has(word)) ||
      !/^(?:(?:d[aeo]s?|e|[A-ZÀ-ÖØ-Þ0-9][\p{L}\d'&-]*)(?: +|$)){1,7}$/u.test(
        suffix,
      )
    )
      return;
    place = rest.slice(0, end).trim();
    tasks = afterPlace(rest.slice(end));
  }
  if (!tasks || !place) return;
  return options(upper(place), tasks, period, key(place) === "loja");
}
export function structure(input) {
  return formats(input)?.sentence;
}
export function suggest(input) {
  const s = input.trim();
  const known = structure(s);
  if (known) return known;
  if (
    !s ||
    s.length > 1600 ||
    /[\n@<>!?]/.test(s) ||
    cautious.test(key(s)) ||
    /\d/.test(s) ||
    key(s)
      .split(/[^a-z-]+/)
      .some((word) => activityStarts.has(word))
  )
    return s;
  return upper(s) + (/[.!?;:]$/.test(s) ? "" : ".");
}

export function reviewNote(choices, original, proposal) {
  if (!choices && original.trim() === proposal)
    return "Mantive seu texto para não mudar o sentido. Você pode editar antes de aceitar.";
  if (!choices && proposal === suggest(original))
    return "Ajustei apenas a escrita. Confira as atividades e edite o que precisar.";
  return "Confira se tudo corresponde ao que você fez.";
}

// The vacancy matcher uses the same vocabulary, never the job ad as a source of facts.
export function activityVocabulary() {
  return entries.map(([name, forms, action]) => [name, action, ...forms.split("|")]);
}
