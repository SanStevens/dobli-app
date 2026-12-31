# Procurar emprego · Ciclo 13.6

## Como usar

1. Entre em **Meu Dobli → Procurar emprego** ou abra a opção no fluxo do currículo. A tela inicial continua com os dois cartões originais.
2. Escolha um currículo salvo no espaço atual. Confira o perfil e toque em **Usar este currículo**. Sem documento suficiente, toque em **Preparar meu currículo** ou continue o rascunho. Depois de aprovar o modelo, confira o currículo antes da busca.
3. Escolha um cargo ou escreva outro. **Busca avançada** permite até cinco cargos. Cada sugestão mostra de onde veio. Um cargo sugerido nunca vira uma experiência no currículo.
4. Escolha o país. Para pesquisar no estado inteiro, selecione a UF e deixe **Todas as cidades**. Para refinar, procure o município pelo nome, mesmo sem acentos. No exterior, escolha a região se disponível e digite a cidade se quiser. Trocar de país limpa as seleções anteriores. Trocar de região limpa a cidade.
5. Escolha o período e a modalidade. Toque em **Ver oportunidades**. A página abre em tela cheia na aba **Links de vagas**, montada sem internet. Abra apenas a pesquisa que interessa. Na busca avançada, use **Ver links para** para mudar de cargo. Cada grupo explica seu destino. O atalho do Sine abre o serviço oficial para preencher os filtros lá.
6. Onde houver cobertura, **Buscar no Dobli** abre uma revisão separada. Confira os termos e ajuste **Escolher fontes**. Só uma fonte vem marcada. Toque em **Procurar vagas** para enviar os filtros aos serviços escolhidos. A candidatura fica a seu critério no site de origem.
7. Para comparar requisitos, toque em **Analisar vaga**. Para links compatíveis, confirme a consulta do anúncio. Para os demais, cole a descrição. Apenas uma proposta de resumo aceita explicitamente pode voltar ao currículo.
8. Em **Links de vagas**, escolha o cargo e procure **Posts e contratações** e abra uma pesquisa no LinkedIn ou Google. O site pode pedir login. Confira a data no post, em especial no intervalo de três dias. As buscas externas podem usar períodos aproximados.
9. Volte aos filtros com **Voltar** ou **Editar filtros**. Use **Trocar cargo** para revisar as opções sugeridas. Para sair e descartar a sessão de busca, use o botão de fechar.

## Filtros e resultados

- Uma cidade brasileira reconhecida com UF no currículo pode aparecer como sugestão após a confirmação. A pessoa escolhe se aceita. Nada é enviado ao escolher o local.
- **Ampliar região de busca** combina a cidade de referência com até quatro outras, inclusive de outras UFs. Escolher um raio substitui a lista manual. A distância entre coordenadas municipais é aproximada e em linha reta. Confira as cidades próximas antes de pesquisar. O app não mede tempo de viagem.
- Escolha remotas no Brasil ou no Brasil e no exterior. Inclua Remote OK na revisão para pesquisar vagas internacionais compatíveis ou use o atalho global. Presencial e híbrido desligam a ampliação de remotas.
- A aba de links permite escolher um destino por vez. Os sites têm filtros próprios e podem ignorar período, cidade ou modalidade. Confira as datas de posts especialmente nos períodos de 3 e 15 dias.
- **Refinar a busca** aparece com a busca avançada. Contrato, escolaridade, experiência, jornada e inclusão usam termos do anúncio recebido. Salários usam limites mensais explícitos em reais. Esses filtros são locais. Se faltar informação, o anúncio recebe um aviso. **Exigir informações completas** elimina esses casos. A escolha de fonte restringe os serviços da consulta integrada.
- A compatibilidade compara termos do anúncio com os campos do currículo. Nunca representa probabilidade de contratação. Os alertas de cobrança são pistas para revisão. Confira a autenticidade do anúncio original.
- Ordene por compatibilidade, data, distância, região ou vagas ainda não vistas. Havendo mais de um grupo, refine por local. A falta de UF em um nome coincidente fica marcada para confirmação.

## Dados e consentimento

O documento precisa de nome e de pelo menos um campo profissional preenchido. Formação, habilidades e projetos contam para primeiro emprego. Arquivo original, texto bruto pendente e foto não contam. A confirmação abre a análise local das informações preenchidas. As sugestões usam regras do Dobli, sem serviço externo de IA.

A consulta integrada usa `roles`, `days`, `mode`, `country`, `region`, `place` e `sources`. Os filtros brasileiros ampliados podem incluir `extra`, `radius` e `reach`. As pesquisas externas incluem o cargo escolhido e filtros compatíveis com o destino. A cidade começa vazia. A validação rejeita números, e-mails, formatos comuns de links e combinações do nome do perfil. Texto livre ainda exige revisão. O pedido de busca não inclui o currículo, identificador do documento, credenciais do usuário, telefone, e-mail, foto ou arquivo.

Por padrão, os resultados ficam em memória. O botão de guardar salva uma configuração por espaço local. A nova configuração substitui a anterior. A pessoa pode salvar até 100 vagas e ocultar até 100 vagas e 100 empresas. A marcação de vistas dura até sair, salvo quando a pessoa ativa **Lembrar vagas vistas**. Nesse caso ficam até 100 links no aparelho. **Vagas salvas e histórico** permite remover favoritos, apagar a busca salva e limpar o histórico, inclusive as ocultações. As preferências ficam fora do currículo e da sincronização. Cancelar interrompe a espera e descarta respostas tardias. Uma consulta já enviada pode ter chegado ao serviço. O navegador e os sites abertos podem registrar visitas ou manter histórico. O Dobli não envia candidatura, não escreve a recrutadores e não usa uma sessão do LinkedIn para coletar conteúdo.

## Cobertura e manutenção da localização

- O seletor oferece 249 países e territórios e as divisões principais disponíveis no conjunto ISO. As regiões usam o código do país como parte da identificação. A cidade fora do Brasil é opcional e digitada. O texto da profissão permanece como a pessoa escreveu. Para buscas no exterior, pode ser útil informar o cargo no idioma da vaga.
- No Brasil, a lista inclui as 27 UFs e 5.571 localidades da [API do IBGE](https://servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado), incluindo Brasília e Fernando de Noronha. Os rascunhos da pessoa ficam intactos. Para revisar mudanças, execute `node scripts/job-cities.mjs` ou passe o caminho de uma resposta JSON salva. O script gera só as diferenças sobre a versão instalada de `estados-cidades`. Refaça a comparação quando atualizar a dependência.
- O arquivo `regions.mjs` pode ser regenerado com `python3 scripts/job-regions.py` em ambiente Debian com `iso-codes`. A licença acompanha o HTML. Os dados geográficos são locais. O aplicativo não consulta GPS, IP para localização ou serviços de mapas.
- `search-links.mjs` organiza o diretório de pesquisas. O modo integrado está configurado para Brasil, Estados Unidos, Canadá, México, Argentina, Chile, Colômbia, Peru, Uruguai, Equador, Bolívia e Paraguai. Fora do Brasil usa apenas a Joonow. A disponibilidade de resultados varia. Outros países usam a página de links. Motores externos podem ignorar algum filtro. Sempre conferir o anúncio.
- Para a consulta integrada, a região deve ser identificável no retorno. Um município precisa coincidir com a cidade solicitada. Fontes de alcance mundial ficam de fora ao escolher uma região. A pesquisa descarta resultados sem dados suficientes para verificar o local selecionado.

## Coordenadas e consumo

A base usa o [CSV de municípios de Kelvin S. do Prado](https://github.com/kelvins/municipios-brasileiros/blob/main/csv/municipios.csv) sob [licença MIT](municipios-LICENSE.txt). Rode `node scripts/job-points.mjs municipios.csv` sempre que mudar a lista de cidades. O gerador confere a correspondência por UF e nome, incluindo 17 variações, e grava coordenadas com três casas decimais.

A busca por raio usa consultas por UF e confere as cidades dos anúncios recebidos. Para muitas combinações de municípios e cargos, as consultas também são agrupadas por estado. Há um teto de 15 consultas à Joonow por busca. A cobertura pode ser parcial. O app recebe lotes progressivos. Até quatro consultas completas são reaproveitadas por dois minutos na mesma sessão. **Revisar fontes e buscar de novo** força nova consulta.

A prévia exige `PREVIEW_LIMIT`. O editor comum aceita o vínculo opcional `SEARCH_LIMIT` para limitar a frequência da busca por IP. Esse vínculo precisa ser configurado na implantação. A branch não altera a produção.

## Manutenção

- `src/employment/profile.mjs` organiza as sugestões e a comparação local. A ordenação prioriza títulos coincidentes e termos em comum. Não representa probabilidade de contratação.
- `src/employment/policy.mjs` define filtros, janelas, datas e destinos permitidos. `src/employment/dialog.js` controla a preparação. `src/employment/opportunities.js` e `opportunities.css` controlam a página, o cancelamento e a volta aos filtros. O histórico registra apenas o nome da página. `index.js` valida os destinos antes de abrir o navegador no app.
- `publication/job-search.mjs` contém os conectores. A busca executa até quatro tarefas por vez, limita leituras e aceita resultados parciais. Depois de 12,5 segundos não inicia tarefas adicionais. A tela encerra a espera em 22 segundos.
- O HTML avulso consulta as fontes diretamente. Elas podem bloquear a leitura no navegador. O editor hospedado e o aplicativo usam `POST /api/empregos` após implantação de `publication/editor.mjs`. Os dois caminhos validam os filtros e descartam anúncios sem data, antigos ou futuros. A deduplicação usa o link ou a combinação de título, empresa, local e dia.
- No servidor, `DOBLI_JOB_SOURCES` aceita os identificadores abaixo separados por vírgula. A ausência da variável permite os três grupos. Uma string vazia desativa os três. A seleção do usuário só restringe essa lista. `DOBLI_JOB_BOARDS` limita as empresas ao subconjunto escolhido do mapa `boards`.

| Grupo | Origem e limite da consulta | Tratamento |
|---|---|---|
| `jobs` | [Joonow](https://www.joonow.com/pt-br/desenvolvedores), até 20 anúncios com um cargo ou 12 por cargo com vários | Usa a data de publicação e exibe o crédito com link. Conferir [condições e limites](https://www.joonow.com/pt-br/termos-da-api) antes da ativação em produção. |
| `boards` | Greenhouse, páginas das empresas cadastradas | Usa a primeira publicação. A última atualização sozinha não comprova a data. Até duas consultas de detalhe por empresa. |
| `remote` | Remote OK, sem restrição de cidade e em modalidade compatível | Seleciona indicações de alcance mundial, Brasil ou América Latina. Confirmar elegibilidade no anúncio. |

A consulta automática de posts é independente. Exige a seleção de `posts`, a variável de servidor `DOBLI_INDEXED_POSTS=enabled`, o segredo `BRAVE_SEARCH_KEY` e um limitador `JOB_SEARCH_LIMIT` com método `limit`. Sem essa configuração os atalhos manuais continuam disponíveis. A busca restringe o índice a posts públicos e mantém os resultados fora das vagas com data verificada. Não incluir chaves no HTML ou no aplicativo.

## Validação antes da publicação

Execute `npm run test:employment` com Chromium. O teste usa currículos fictícios, fontes simuladas e interceptação de rede. Verifica o HTML avulso e a rota web, filtros, seleção de fontes, datas, falhas, repetição, troca de currículos, cancelamento, posts e aprovação do resumo. Para empacotar a versão web, execute `DOBLI_PUBLICATION_STAGE=enabled node build.mjs` e depois `node publication/build.mjs`. Esses comandos não publicam o aplicativo.

### Registro da validação local de 29 de dezembro de 2026

- A versão 5.13.5 removeu o conector dos diários oficiais. Uma consulta com o identificador antigo é recusada antes de qualquer acesso externo. Os testes cobrem a volta pelo navegador, a troca de abas sem repetir consultas e a ausência de dados pessoais no endereço.
- A lista local foi comparada por UF com todos os nomes retornados pelo IBGE. A troca de país, a seleção estadual, a cidade opcional e a mudança de cargo foram testadas sem consultar a rede. O teste de interface cobre 320, 390, 768 e 1.050 pixels de largura e o HTML avulso em 360 pixels.
- Em uma consulta real de 30 dias por Atendente, a Joonow retornou 20 anúncios para o Maranhão, limite da consulta, e 13 para São Luís. Todos os 13 indicavam São Luís e MA. A leitura da descrição de um anúncio funcionou. Os números são registros de teste e não representam o total de vagas abertas.
- As cinco páginas de empresas responderam à consulta por Analista. A Remote OK retornou uma oportunidade mundial para Marketing. O aviso de indisponibilidade também foi conferido com respostas simuladas.
- A versão web foi empacotada localmente. Faltam implantação autorizada e testes em Android e iPhone físicos. O acesso a posts pelo LinkedIn depende do site e da sessão da pessoa. O índice opcional permanece desligado. Nenhuma candidatura foi realizada.
