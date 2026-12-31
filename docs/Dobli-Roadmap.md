# Dobli · Roadmap de desenvolvimento

**31 de dezembro de 2026**

A versão 5.13.5 está na main e no site principal. A 5.13.6 segue em teste separado.
O Ciclo 12.6 faz parte do editor 5.12.7, com as melhorias de formatação dos ciclos 12.3 e 12.4.
O Ciclo 12.2 está em piloto web restrito. As pendências do Ciclo 11 e o painel administrativo permanecem em pausa. A edição local continua disponível sem conta ou conexão.

Veja a [entrega dos 12 itens internos](Dobli-Estrutura.md) para conferir o perfil, os espaços locais, as versões de modelos e o roteiro de testes.

## O que já pode ser testado

| Etapa | Entrega | Critério de aceite |
|---|---|---|
| 01 · Arquitetura | Editor com módulos de catálogo, estado, armazenamento e nuvem | Uma edição local funciona sem chamar serviços externos. |
| 02 · Salvamento | SQLite no aplicativo e IndexedDB no navegador | Após a indicação “Salvo”, fechar e reabrir mantém o conteúdo. A galeria só é regravada quando muda. |
| 03 · Rascunhos | Retomada da etapa, seleção de modelo, filtros e versões | Uma sugestão pendente continua pendente. Uma edição concorrente em outra aba gera aviso. |
| 04 · Perfil e documentos | Perfil independente, arquivos, certificados, textos aprovados e atualização seletiva de documentos | Nenhum campo é transferido até a pessoa escolher e confirmar. O original permanece separado. |
| 05 · Modelos | 113 currículos e 29 portfólios com favoritos, recentes, filtros, comparação e preservação da primeira edição | A comparação permite ampliar cada site e percorrer as páginas dos dois PDFs. A configuração de impressão fica no rascunho. |

O [guia do editor](Dobli-Editor.md) cobre os itens 13 a 16 e 18 a 25. O histórico local preserva até três estados anteriores com fotos ao reabrir e editar um documento. Versões anteriores à atualização usam as fotos atuais. O [guia de conexões](Dobli-Conexoes.md) cobre os itens 17 e 26 a 29. O envio automático é opcional por item e o recebimento exige confirmação. Os testes entre aparelhos foram simulados.

## Ciclo 01 · Experiências e perfil

O editor e o perfil permitem salvar empregos, formações, cursos, certificados, habilidades e idiomas separadamente. Os modelos continuam recebendo texto. A pessoa pode escolher uma experiência para o portfólio e manter todas no currículo. O [guia do editor](Dobli-Editor.md) descreve a compatibilidade com rascunhos anteriores e os testes de exportação.

## Ciclo 02 · Galeria de trabalhos

Disponível para teste no editor e no perfil. O projeto guarda título, descrição, ordem das fotos, comparação e seleção para exportação. Os sites usam um divisor interativo. A impressão mostra as duas fotos inteiras. Documentos sem projetos organizados continuam usando os modelos preservados.

O teste de dois projetos com quatro fotos gerou 26 PDFs de uma página A4. As páginas web passaram pela verificação de largura a 360 e 1.200 pixels. Falta medir memória e desempenho em Android e iPhone físicos, incluindo a galeria cheia.

## Ciclo 03 · Movimento dos portfólios

Os 26 modelos mantêm **Original** como padrão. **Suave** e **Cinema** podem ser testados e repetidos na prévia antes de aplicar. O ajuste acompanha a versão do modelo no documento. A galeria ampliada permite trocar fotos com um gesto e fechar ao puxar para baixo. O PDF continua estático.

A suíte local verificou os modelos, o modo leve, a redução de movimento e os gestos em Chromium. No fluxo de edição testado, o HTML baixado coincidiu byte a byte com a prévia após reabrir o documento. Falta medir fluidez e memória em Android e iPhone físicos.

## Ciclo 04 · Recuperação de documentos

A lixeira mantém o documento, suas fotos e versões anteriores até a exclusão definitiva ou a limpeza do espaço. A restauração mantém o envio desligado. A cópia local com senha recupera o rascunho atual como novo documento. Em caso de conflito ou erro de salvamento, o editor oferece uma cópia de emergência.

Os testes cobrem cancelamento, senha incorreta, alteração do arquivo, reabertura offline, restauração entre instalações e conflito entre abas. A sincronização foi verificada com serviços simulados. Confira o [guia de recuperação](Dobli-Editor.md).

## Ciclo 05 · Abertura, memória e prévias

O aplicativo inicializa as ferramentas de PDF e de leitura de imagem sob demanda. A faixa de modelos usa miniaturas menores. As prévias de currículo e a ampliação desenham as páginas que estão perto da tela. A busca reutiliza as informações das edições do catálogo.

Em três rodadas no Chromium, a mediana de abertura passou de 318 para 248 ms e a troca de portfólio com 12 fotos passou de 128 para 109 ms. Consulte [o método e os limites das medições](Dobli-Desempenho.md).

## Ciclo 06 · Estabilidade e recuperação em teste

A versão de teste 5.6.0 mantém a gravação local a cada edição e agrupa mudanças consecutivas que ainda aguardam gravação. Em caso de erro no rascunho, é possível tentar salvar novamente ou baixar uma cópia com senha. O conflito com outra aba permite a cópia e impede sobrescrever a outra edição. Ao receber o aviso de segundo plano, o editor libera recursos temporários e pede a pausa da leitura de PDF. O aplicativo nativo oferece reabertura caso o sistema interrompa o processo de exibição.

A validação local inclui falta de espaço simulada em IndexedDB e SQLite, falha na gravação de foto, conflito durante a nova tentativa, retomada com o mesmo PDF e restauração em outro perfil offline. O teste de atualização usa rascunhos da 5.5.3. Consulte o [guia do editor](Dobli-Editor.md) e execute `npm run test:stability` com Node 24 e `CHROMIUM` configurado.

### Validação pendente em Android e iPhone físicos

Usar apenas documentos fictícios e instalações de teste. Preservar uma cópia separada antes de trocar a versão.

| Cenário | Resultado a conferir |
|---|---|
| Alternar de app, bloquear a tela e reabrir sem rede | Retomar o último rascunho confirmado, sem aceitar sugestões |
| Interromper a leitura pelo seletor de arquivo ou pelo sistema | Retomar as páginas já salvas com o mesmo PDF, sem duplicar ou adicionar o original à biblioteca |
| Pouco espaço ao gravar texto e fotos | Exibir aviso, conservar a última gravação completa e aceitar nova tentativa |
| Pressão de memória com 12 fotos e PDF longo | Medir fluidez, memória e tempo de retorno. Reabrir o editor se o processo for encerrado |
| Atualização da instalação e recuperação de cópia | Conferir campos, fotos, edição do modelo e abertura do PDF compartilhado |

O sistema pode encerrar o aplicativo sem aviso. Só a indicação **Salvo** confirma que a gravação local terminou. A exportação dos pacotes Expo para as duas plataformas não substitui o teste de instalação. O painel administrativo continua em pausa.

## Ciclo 07 · Importação inteligente 2.0 em teste

A versão 5.7.0 acrescenta leitura local de Word, revisão de repetições, organização opcional de fichas de emprego, formação, cursos e certificados e alertas para datas de previsão ou validade já passadas. O [guia do editor](Dobli-Editor.md) descreve as escolhas e os limites.

A verificação no Chromium cobre um currículo fictício com tabela, cabeçalho, rodapé, links, períodos por extenso, informações repetidas e atualização de rascunho. O teste compara o PDF com os dados aprovados e confere se o arquivo original baixado corresponde ao enviado. Ainda falta validar o seletor de DOCX, a reabertura e o compartilhamento em Android e iPhone físicos. Antes de ampliar as regras, comparar mais layouts de currículos com dados fictícios ou autorizados.

## Ciclo 08 · Experiência profissional personalizada em teste

Na 5.8.0, a pessoa escolhe o objetivo por documento ou segue sem marcar. O atalho de primeiro emprego permite começar pelo nome. As perguntas ficam na revisão existente e apontam para os campos do editor. Quem usa fichas pode adicionar outra sem apagar as antigas.

A área escolhida manualmente tem prioridade. Quando a área está vazia, a sugestão pode vir da profissão ou do texto. **Outro** permite usar orientações gerais. O Dobli usa regras locais para 15 áreas e preserva o modelo já escolhido ao rever os dados. As sugestões consideram o objetivo, as fotos, os favoritos e o espaço para experiências. A cor só muda com um toque e é salva por edição do modelo.

O teste `npm run test:personalization` verifica as combinações de objetivos e áreas. No navegador offline, percorre um currículo de primeiro emprego e um portfólio de mudança de área. Confere a reabertura, a troca de área, os atalhos, a aplicação e a reversão da cor e o texto exportado. A escolha de objetivo não faz parte da sincronização entre aparelhos.

Ainda é preciso conferir em aparelhos físicos o teclado na navegação por perguntas e a abertura de arquivos locais pelo navegador. Antes de trocar de versão, faça uma cópia protegida do rascunho. O navegador pode separar o armazenamento por arquivo.

## Ciclo 09 · Qualidade do currículo antes da exportação

### Escrita e resumo em teste

Na versão 5.9.0, **Responder tocando** cobre as 15 áreas do perfil. A busca local entende nomes de atividades e expressões cadastradas, inclusive sem acentos. O Dobli sugere uma área quando reconhece o perfil. Mudar o filtro mantém as escolhas e não altera a profissão. O rascunho guarda a área consultada e as atividades marcadas. A busca é temporária. Ao aceitar a experiência, as escolhas são limpas.

**Montar meu resumo** permite escrever uma frase e escolher experiências, habilidades, projetos, formação e cursos. O objetivo muda a ordem das opções. As fichas aparecem separadamente e cada campo livre aparece como um único bloco para preservar o contexto. A sugestão organiza trechos, sem encurtar textos longos automaticamente. Revise a proposta completa, inclusive datas e nomes. Só **Aceitar** substitui o resumo. Cancelar, fechar a janela ou manter o original descarta a proposta pendente.

Os campos ocultos do portfólio ficam fora da seleção. Ao aceitar, os trechos passam a fazer parte do resumo. Se decidir ocultar uma informação depois, revise também o resumo ou desmarque essa seção em **Escolher o que mostrar**. Nenhuma busca ou proposta pendente vai para o PDF, o site ou a sincronização.

Para conferir offline, execute `npm run test:assistant`. O roteiro cobre as 130 atividades, a reabertura, a seleção em mais de uma área, o cancelamento e a exportação. Em celular físico, confira a posição do teclado, a rolagem de fichas longas e o botão de voltar.

### Revisão Dobli antes de compartilhar

Na versão 5.10.0, a revisão reúne avisos de privacidade, possíveis erros e ideias opcionais. As ideias consideram o objetivo e os dados preenchidos. Uma pessoa em busca do primeiro emprego pode receber uma sugestão de mostrar um projeto de estudo. Ideias opcionais ficam fora da contagem de alertas.

A revisão procura contatos incompletos, endereços repetidos, datas em ordem inversa, previsões e validades passadas, textos de exemplo e possíveis repetições. As propostas de remoção cobrem fichas idênticas, itens repetidos em habilidades ou idiomas e blocos de texto duplicados por inteiro. Outras coincidências pedem conferência manual. **Editar** abre o campo original. **Aceitar** atualiza o documento aberto e permite desfazer. A pessoa volta pela prévia antes de enviar uma alteração feita a partir da tela final.

O portfólio respeita a seleção de campos e projetos. Uma cópia do e-mail ou telefone oculto em outro texto visível pode gerar um alerta. Os títulos e descrições de projetos selecionados entram na conferência, mesmo se as fotos estiverem ocultas. O aviso indica onde conferir sem repetir o contato. A revisão usa regras locais, sem envio para IA. Ela não lê texto dentro de imagens, não testa os sites e pode deixar passar formatos de data ou dados pessoais. Confira manualmente o conteúdo final.

A prévia e a tela de envio acrescentam o resultado da análise do PDF à contagem exibida na janela. A análise é reaproveitada enquanto o arquivo gerado for o mesmo. A revisão de conteúdo é opcional. O aviso de diagramação antes de enviar um PDF com problemas continua exigindo confirmação.

Para validar, execute `npm run test:review` e `node test-works.mjs`. Os testes offline incluem fichas e textos livres, campos ocultos, edição de projeto, comparação, desfazer, retorno ao mesmo modelo, exportação e reabertura. Foram usadas larguras de 320, 390 e 768 pixels. Em Android e iOS físicos, ainda falta verificar teclado, foco, rolagem e abertura de arquivos. Preserve uma cópia protegida antes de trocar o HTML de teste.

## Ciclo 10 · Evolução dos modelos em teste

A versão 5.10.1 mantém a revisão da 5.10.0 e traz três famílias locais. Brotar destaca os estudos, Ateliê dá espaço à galeria e Meridiano organiza o perfil profissional. Cada uma oferece um currículo e um site. Os sites reutilizam estruturas existentes com estilos próprios. O PDF do portfólio tem configuração de impressão vinculada a uma edição específica. A tela inicial continua com duas ações.

- **Escolha.** Em **Novas famílias**, veja as opções com os seus dados. Em **Sugestões**, confira os motivos da recomendação. A primeira escolha e os documentos abertos mantêm a lógica anterior. A pessoa decide quando trocar.
- **Comparação.** O painel permite comparar com a opção anterior ou buscar outra. A alternativa ocupa A e o modelo atual ocupa B. Ampliar, rolar e fechar não substituem a seleção. As páginas de cada PDF são desenhadas conforme entram na área visível.
- **Desempenho.** O HTML contém as definições necessárias para uso offline. A leitura das configurações de impressão e a geração de miniaturas ocorrem sob demanda. As opções da busca são paginadas de 12 em 12. Em listas com mais de 180 itens o seletor mostra até 33 nomes próximos e um atalho para buscar no catálogo completo. A faixa de modelos também tem tamanho limitado. A memória temporária guarda até 24 miniaturas de PDF por sessão da prévia. Miniaturas de sites usam o retrato e até duas fotos reduzidas. O arquivo exportado usa as imagens selecionadas no documento.
- **Versões.** Cada item local em `src/collections` tem tipo, ID a partir de 1000000 e versão inteira. A faixa abaixo desse limite mantém os modelos originais e as edições do catálogo remoto. Para atualizar, acrescente arquivos com o mesmo ID e a próxima versão, mantendo os anteriores. O site aponta para `printId` e `printVersion`. O CSS pertence à versão do site. Registre os arquivos novos com o respectivo SHA-256 em `releases.json`, preservando os registros anteriores. Os ajustes do usuário também são separados por versão.
- **Validação.** A montagem verifica os arquivos registrados, a sequência de edições, propriedades de layout, IDs repetidos e correspondência entre site e impressão. O comando `npm run test:models` percorre o catálogo no Chromium, testa os PDFs A4 e as galerias e exercita busca, comparação e reabertura. Para comparar com uma versão anterior, informe o arquivo HTML em `DOBLI_PREVIOUS`. A verificação de texto procura limites de página, sobreposições e trechos de controle. Uma página final com pouco texto gera orientação, sem reprovar a verificação de margens.
- **Escala e compatibilidade.** O teste de navegador adicionou 1.500 opções simuladas de cada tipo. Conferiu a última opção da busca e a manutenção da versão anterior após uma atualização. A comparação com a 5.10.0 usou uma primeira folha renderizada e o HTML de um site de exemplo. Os 142 modelos reais do pacote são a referência para a contagem de opções disponíveis.
- **Validação pendente.** Testar velocidade, toque, memória, fotos e impressão em Android e iOS físicos. Fazer uma cópia de segurança antes de trocar o HTML. Navegadores podem separar os rascunhos por arquivo. Nenhuma configuração remota foi alterada neste ciclo.

## Ciclo 11 · Sincronização e contas em pausa

A versão 5.11.0 permite comparar dados locais e remotos antes de escolher informações. Continuam pendentes a validação em aparelhos reais, a configuração externa dos provedores sociais e as verificações completas de recuperação, conflitos, isolamento e exclusão de conta no serviço real.

## Ciclo 12 · Publicação de sites e currículos online

O piloto 5.12.7 está disponível em [dobli.kavri.site](https://dobli.kavri.site/). A publicação está restrita à conta de teste. O editor permite escolher o endereço, a validade e os dados visíveis, proteger com senha e confirmar antes do envio. O leitor de PDF e a tela de proteção do portfólio foram verificados com exemplos fictícios já retirados. Faltam a validação do envio pela sessão real em aparelhos físicos e os controles para ampliar o piloto. Veja o [roteiro atualizado](Dobli-Publicacao.md).

### 12.3 · Preenchimento e revisão

O editor, o perfil e a conferência da importação compartilham a validação local. Os campos de telefone e mês/ano recebem máscaras conforme a digitação. O ano isolado continua válido. A revisão identifica datas impossíveis, períodos invertidos e trechos repetidos entre seções. Os avisos de DDD e de domínio de e-mail não comprovam que o contato está ativo.

A sugestão de cidade exige correspondência do município com a UF. Um nome iniciado por @ pode ser apresentado como possível Instagram. Nenhuma rede é consultada. O documento importado original fica separado das edições. A função para CEP permanece disponível no código sem criar um novo campo de endereço.

### 12.4 · Texto e saída

A pessoa pode experimentar estilos, revisar a versão em tópicos de uma experiência reconhecida, desfazer e refazer antes de confirmar. O PDF mede os trechos com as fontes usadas e acrescenta links aos contatos exibidos. Os novos documentos identificam o modo de formatação em seus dados. Abrir um documento anterior preserva a renderização original. Aceitar a formatação de texto permite usar o novo modo.

As verificações automáticas cobrem o catálogo de 113 currículos, 29 portfólios, exportações, campos privados e funcionamento offline. A revisão visual em aparelhos reais permanece pendente.

### 12.5 · Próxima validação

Testar em Android e iPhone físicos a posição do cursor com o teclado aberto, colar e corrigir números, alternar de aplicativo, reabrir o rascunho e tocar nos contatos em leitores de PDF. Conferir a versão web em sessão autorizada antes de ampliar o piloto. Cada publicação continua dependendo de aprovação.

### 12.6 · Variedade dos currículos

- **A** · 36 cores em seis paletas com texto, títulos, linhas e fundos coordenados.
- **B** · 12 estruturas distribuídas pelos mesmos 113 nomes. A edição usada em documentos antigos permanece disponível.
- **C** · Recomendações para 15 áreas e pesquisa por área, estrutura e paleta.
- **D** · Três alternativas com prioridade para cores e estruturas diferentes. A escolha depende de um toque da pessoa.
- **E** · Verificação na compilação e testes de semelhança entre pares, miniaturas, limites A4, modelos anteriores e exportação.

A versão 5.12.7 preserva os 29 portfólios e acrescenta níveis compactos de habilidades e idiomas aos 113 currículos. A validação com e sem foto em aparelhos físicos continua pendente.

## Ciclo 13 · Inteligência artificial Dobli

Evoluir a escrita contextual, sugestões por vaga e organização de projetos. Priorizar processamento local e pedir aprovação para cada envio externo.

### Ciclo 13.1 · Escrita local de experiências

Na versão 5.13.1, o assistente oferece duas redações para cada uma das 130 atividades reconhecidas em 15 áreas. A busca guiada também encontra verbos como “agendar exames”. A pessoa pode trocar a redação mantendo a apresentação em tópicos ou em frase. A ficha de experiência oferece a mesma alternativa em **Melhorar meu texto**. Editar protege a versão manual de novas trocas.

O rascunho conserva a proposta pendente sem aplicá-la ao documento. Negativas, períodos invertidos e relatos parcialmente reconhecidos passam pela revisão sem virar novas atribuições. O assistente funciona offline. O Ciclo 13.2 aproveita esse vocabulário para comparar o currículo com uma vaga.

Para validar, execute `npm run test:writing`, `npm run test:assistant` e `npm run test:records`. Confira também em um celular físico com o teclado aberto.

1. Digite “trabalhava numa loja recebia mercadoria atendia cliente e ajudava no caixa”.
2. Toque em **Ver sugestão**, **Em tópicos** e **Outra sugestão**. Confira se o texto descreve apoio ao caixa.
3. Aguarde o indicador de salvamento, feche e reabra o rascunho. A proposta deve continuar em tópicos e aguardando aprovação.
4. Edite a proposta e escolha **Manter original**. Confira se o documento recebeu o relato original.
5. Repita com “não operava o caixa” e confira se a negativa foi preservada.

### Ciclo 13.2 · Análise de vaga e revisão do resumo

A entrada inicial é **Analisar vaga**, na etapa **Confira seus dados** do currículo. A tela inicial e o portfólio permanecem iguais. O assistente usa regras locais, considera apenas o currículo em edição e não atribui notas de compatibilidade.

1. Desconecte a rede e cole uma descrição de até 12 mil caracteres. Verifique os requisitos, diferenciais e atividades. Abra um termo para comparar os trechos. Faça o teste com Excel básico no currículo e avançado na vaga.
2. Em **Treinar entrevista**, responda e peça uma dica. A resposta não entra no currículo. Em **Adaptar meu resumo**, os trechos começam desmarcados. Compare a sugestão com o original, edite e cancele. Aceite uma segunda proposta e teste **Desfazer** e **Refazer**.
3. Cole dois links sem conexão e depois reconecte. A consulta só deve começar ao tocar na vaga desejada. Confira o texto encontrado, cancele uma segunda busca e teste um link indisponível. Cole a descrição quando o portal não permitir a leitura.
4. Confirme em Android e iPhone físicos a rolagem, o teclado e a retomada. Teste com anúncios públicos ativos após autorização para implantar o serviço.

A consulta envia apenas o endereço canônico escolhido, sem os parâmetros de campanha. O editor web usa `POST /api/vaga` e o WebView do aplicativo usa o mesmo serviço em `dobli.kavri.site`. O HTML local consulta o portal diretamente e fica sujeito às permissões do navegador. O serviço aceita rotas públicas específicas, sem credenciais ou redirecionamentos. Ele lê texto estruturado ou dados públicos da vaga. A etapa de comparação continua no dispositivo.

Para empacotar a versão web, use `DOBLI_PUBLICATION_STAGE=enabled node build.mjs` e `node publication/build.mjs`. O arquivo `build/worker/editor.mjs` inclui o leitor de vagas. A compilação não implanta o serviço. O teste de integração usa respostas simuladas dos portais. A verificação com links reais ainda está pendente.

### Ciclo 13.3 · Procurar emprego

A busca parte de um currículo escolhido pela pessoa. Sem um documento pronto, o Dobli orienta a criação e volta à confirmação depois da escolha do modelo. A busca padrão aceita um cargo. A avançada permite até cinco. A pessoa escolhe entre 24 horas, 3, 7 ou 30 dias e confere os filtros e fontes antes de consultar.

O [guia de busca](Dobli-Busca-de-Emprego.md) separa recomendações locais, fontes de vagas e posts públicos. A candidatura é sempre manual. Para validar o ciclo em produção, faltam a implantação autorizada, a verificação com os portais reais e o teste nos celulares. O índice automático de posts é opcional e permanece desligado.

### Ciclo 13.4 · Busca por localização e economia de dados

A pessoa escolhe o país, o estado ou região e, opcionalmente, a cidade. O índice local do Brasil foi conferido com a API do IBGE. Uma mudança de país limpa a região e a cidade. Trocar de estado limpa a cidade anterior.

A página de links funciona offline até a pessoa abrir um destino. As consultas integradas continuam disponíveis separadamente, com uma fonte pré-selecionada. O [guia da busca](Dobli-Busca-de-Emprego.md) registra a cobertura, os testes reais e os limites. Faltam conferir os atalhos em aparelhos físicos e implantar a versão web mediante autorização.

### Ciclo 13.5 · Página Oportunidades

O fluxo inicial verifica o currículo e reúne as escolhas. **Ver oportunidades** abre uma página própria com os links por categoria, a pesquisa integrada e a análise de vagas. A lista de links é local. Alternar entre links e resultados não repete a consulta. O botão de voltar retorna aos filtros. A busca em diários oficiais foi retirada do cliente e do servidor.

### Ciclo 13.6 · Filtros e precisão

A branch de testes inclui sugestão de cidade, municípios combinados, raio em linha reta, alcance das vagas remotas, cargos relacionados e filtros opcionais. A tela de oportunidades recebe resultados progressivos, indica informações ausentes e permite organizar, salvar e ocultar anúncios.

O [guia de busca](Dobli-Busca-de-Emprego.md) registra os limites de cobertura. Antes da promoção, conferir o fluxo em aparelhos físicos, o consumo em carga e a configuração do limite de consultas. A publicação em produção depende de aprovação separada.

## Ciclo 14 · Lançamento oficial

Preparar Android e iOS assinados, testes com convidados, política de privacidade, termos, monitoramento e materiais das lojas.

## Referência das etapas técnicas anteriores

A numeração das etapas abaixo pertence ao plano técnico inicial. A sequência atual segue os ciclos descritos acima.

### Etapa 07 · Assistente de escrita

O assistente de escrita funciona no aparelho com regras locais. A pessoa pode escrever livremente ou escolher entre 130 atividades em 15 áreas, incluindo Saúde, Direito e Pesquisa e marketing, e um atalho com as mais usadas. Local e período são opcionais. Com duas atividades reconhecidas, é possível comparar a frase e os tópicos antes de escolher. A pessoa pode aceitar, editar ou manter o texto original. Uma nova experiência começa sem as escolhas anteriores.

Para testar, abra **Gerar meu Currículo → Responder tocando → Beleza**. Marque duas atividades, toque em **Ver sugestão** e escolha **Em tópicos**. Feche o editor depois de salvar. Reabra o rascunho e confira se a proposta ainda aguarda aprovação. No portfólio, entre pela opção de escrever e escolha **Responder tocando**.

Para atualizar um documento, entre em **Confira seus dados → Atualizar com outro currículo**. Autorize a leitura, escolha um arquivo e toque em **Organizar meus dados**. Em um documento com dados preenchidos, todos os campos começam desmarcados. Em um documento vazio, as sugestões vêm marcadas para revisão, exceto contatos que gerem avisos de formato. Só o botão **Aceitar** aplica os campos selecionados. Cancelar descarta as edições da janela e conserva o texto lido no rascunho.

Experiências, formação, cursos, certificados, habilidades, idiomas e projetos permitem acrescentar ou substituir. Os dados iguais ficam fora da lista de mudanças. A revisão sinaliza períodos invertidos, inclusive com meses por extenso, e trechos em andamento. A leitura depende da organização do arquivo. Verifique principalmente colunas, fotos digitalizadas e campos sem título. O filtro de linhas com rótulos como CPF ou RG não faz anonimização do arquivo.

### Leitura por colunas e fotos

O leitor compara as posições dos blocos de texto em cada página. Quando identifica duas colunas e uma ordem diferente, oferece **Por colunas** e **Ordem original**. O rascunho local conserva as duas opções e suas edições até a aprovação. O histórico local pode conservar versões anteriores. A cópia remota não inclui essas leituras pendentes.

Na prévia da foto, confira a rotação e o contraste antes de tocar em **Ler foto**. A leitura local também atende páginas de PDF sem texto. Até seis trechos de baixa confiança ou possíveis erros de e-mail aparecem para conferência. A pessoa pode tocar em um trecho para selecioná-lo e corrigir a escrita.

Testes no navegador cobriram PDF de duas colunas com cabeçalho, PDF com uma página digitalizada e outra de texto, JPEG de teste girado, cancelamento, revisão e retomada. Ainda faltam fotos de câmera e medições de memória e velocidade em Android e iPhone físicos. Arquivos com três colunas, layouts mistos na mesma página e imagens desfocadas exigem revisão manual.

O domínio, o envio de e-mails por SMTP e a publicação de sites ficam em pausa. O assistente local não depende desses serviços.

### Editor avançado · Etapas 05 e 10

Os ajustes por modelo e versão, a navegação entre folhas, o tamanho do texto e a ordem das sete seções estão disponíveis no editor. O [guia do editor](Dobli-Editor.md) descreve o teste de redução de páginas e como desfazer. Na verificação automática com 110 modelos de currículo e dois tamanhos de fonte, 220 PDFs totalizaram 557 páginas. Os exemplos passaram nas verificações de limites do texto, possíveis sobreposições, tamanho da folha e presença de trechos de controle. A revisão visual de fotos, ornamentos e documentos reais continua necessária.

## Situação das etapas técnicas

| Etapa | Estado e próxima decisão | Como validar |
|---|---|---|
| 06 · Conta e backup | Projeto Supabase ativo em São Paulo. Cadastro, login e cópias manuais implementados. Confirmação, recuperação por código e login social implementados no editor. Faltam homologação e configuração externa dos provedores. | Usar duas contas de teste e dois aparelhos. Confirmar isolamento, exclusão e restauração. Validar conflitos e retomada offline em aparelhos físicos. |
| 07 · Assistente de escrita | Escrita guiada e revisão local disponíveis. A versão em teste inclui 130 atividades e um resumo com seleção de trechos. IA externa fica para uma etapa futura, com controle de custo e consentimento por envio. | Testar profissões, datas e empresas ausentes. Rejeitar qualquer fato novo. Manter Aceitar e Editar. |
| 08 · Sites públicos | Prévia local e piloto web restrito no Ciclo 12.2. | Testar prévia, aprovação, publicação, remoção e expiração em ambiente separado. |
| 09 · Catálogo contínuo | Painel com cadastro, consulta de permissão e revisão separada do site e do PDF. Primeira conta editorial autorizada. Comparar cada nova referência e registrar o que foi adaptado. Preservar os identificadores existentes. | Manter versões anteriores do renderizador quando houver mudanças incompatíveis. Validar textos extensos e impressão em A4. |
| 10 · Qualidade e privacidade | Testes automatizados locais. Validar em Android e iPhone físicos. Sentry opcional no editor com evento de teste confirmado. Validar envio direto no celular e cobertura nativa. | Verificar falta de espaço, interrupções durante importação, leitores de tela e redução de movimento. Medir tempo para abrir, editar e trocar de modelo. |
| 11 · Lojas | Preparar versões assinadas, política de privacidade, validação da exclusão de conta e distribuição de teste. | Aprovar instalação limpa, atualização com documentos existentes e recuperação após reinstalação com cópia. |

## Como testar hoje

1. Abra o aplicativo e escolha **Gerar meu Currículo**. Escreva um texto e espere a indicação **Salvo**.
2. Encerre e abra de novo. Escolha **Gerar meu Currículo** e **Continuar de onde parei**.
3. Escolha um modelo, marque o coração e troque de modelo para comparar.
4. Volte ao início e escolha **Gerar meu Portfólio**. Em **Usar outro documento**, escolha o currículo e marque só os campos desejados.
5. Abra **Meus documentos** para renomear, duplicar ou excluir. Para enviar uma cópia, entre na conta, volte à lista, toque em **Fazer cópia** e confirme o conteúdo.

## Limites da versão de teste

- O arquivo HTML deve ser reaberto no mesmo navegador, perfil e endereço. Use uma janela normal. O armazenamento de arquivos locais varia por navegador. Apagar dados do navegador ou desinstalar o aplicativo pode remover os rascunhos.
- O modo visitante é compartilhado no mesmo perfil do aparelho. Cada conta usa seu próprio espaço local. Sair da conta volta ao visitante e conserva os dados da conta no dispositivo.
- Cada cópia remota é independente e tem limite de 8 MB no aplicativo. Inclui campos preenchidos, texto livre, modelo selecionado e imagens confirmadas. O histórico, o arquivo original, as sugestões pendentes e o texto importado ainda em revisão ficam de fora.
- Uma cópia manual não atualiza automaticamente. A restauração abre outro documento para revisão. A exclusão local não retira uma publicação do ar.
- A simulação dos fluxos de nuvem não substitui o teste com uma caixa de e-mail real. Os exemplos públicos temporários do piloto foram retirados.
