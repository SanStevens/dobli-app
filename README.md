# Dobli

**Dobra, monta e mostra.** O Dobli ajuda a transformar experiências de trabalho em um currículo A4 ou em um portfólio que pode ser salvo como site ou PDF.

<p>
<img src="docs/inicio.png" width="185" alt="Escolha entre portfólio e currículo">
<img src="docs/sugestao.png" width="185" alt="Aprovação do texto">
<img src="docs/curriculo.png" width="185" alt="Prévia do currículo">
<img src="docs/portfolio.png" width="185" alt="Prévia do site">
</p>

## Dobli 5.13.6 · Filtros de oportunidades

Em **Meu Dobli → Procurar emprego**, confirme o currículo, escolha um cargo e toque em **Ampliar região de busca**. Combine até cinco cidades brasileiras ou escolha um raio de 10, 25, 50 ou 100 km. Para o estado inteiro, deixe a cidade em branco.

Ative **Busca avançada** para abrir **Refinar a busca** na etapa de período e modalidade. Confira a [cobertura e os limites](docs/Dobli-Busca-de-Emprego.md) e o [roteiro de teste](docs/Dobli-Previa.md).

## Dobli 5.13.5 · Oportunidades

Em **Meu Dobli → Procurar emprego**, escolha o currículo e confirme a análise local. Quem ainda precisa criar ou completar o documento recebe orientação antes da busca. Escolha os cargos, a localização, o período e a modalidade. Toque em **Ver oportunidades** para abrir a página em tela cheia.

- **Links de vagas** organiza posts, portais e páginas de empresas. Os links ficam prontos sem internet. Cada destino abre ao toque.
- **Buscar no Dobli** permite revisar as fontes e confirmar a consulta onde houver cobertura. A busca em diários oficiais foi removida do aplicativo e do servidor.
- **Voltar** preserva os cargos e filtros. **Fechar busca** encerra a sessão de pesquisa.

## Dobli 5.13.4 · Links de vagas por localização

Em **Meu Dobli → Procurar emprego**, confirme o currículo e escolha o cargo. Selecione o país e, se desejar, o estado e a cidade. Em **Links de vagas**, o Dobli agrupa as pesquisas por tipo de fonte e explica o que cada link abre. Troque de cargo no alto da página para atualizar os links sem acessar a rede.

No Brasil, a lista de cidades depende da UF. **Todas as cidades** permite buscar no estado inteiro. No exterior, selecione a região quando disponível e digite a cidade se desejar. A busca opcional no Dobli começa com uma única fonte marcada e depende da cobertura da região. Consulte os [limites e testes da busca](docs/Dobli-Busca-de-Emprego.md).

## Dobli 5.13.3 · Procurar emprego

Entre em **Meu Dobli → Procurar emprego** ou use o botão no fluxo do currículo. O Dobli sugere cargos no próprio aparelho. Escolha um cargo ou ative **Busca avançada** para combinar até cinco. Confira o período, a modalidade, a região opcional e as fontes antes de pesquisar.

A pessoa pode abrir vagas, buscar posts no LinkedIn e analisar um anúncio. O Dobli não envia o currículo aos buscadores nem faz candidaturas. A preparação funciona offline. Consultar oportunidades atuais exige internet.

O [guia de busca](docs/Dobli-Busca-de-Emprego.md) detalha as fontes, as opções do servidor, os limites e o teste `npm run test:employment`. O histórico da validação com fontes reais está no guia da versão 5.13.6.

## Dobli 5.13.2 · Analisar vaga

Em **Gerar meu Currículo → Confira seus dados**, toque em **Analisar vaga**. A janela do Dobli permite colar a descrição e comparar os trechos com o currículo, mesmo sem internet. Toque em um termo para ver onde ele aparece. Confira níveis, prazos e qualificações no anúncio. O resultado é uma ajuda de leitura e não prevê aprovação.

Com conexão, cole até cinco links de anúncios públicos compatíveis da Gupy, Vagas.com.br, Greenhouse ou Lever. Escolha um para consultar e confira o texto recebido. Se o site bloquear o acesso ou exigir login, cole a descrição. O HTML avulso depende da permissão de leitura do portal. A edição web e o aplicativo usam o serviço do Dobli após a implantação.

**Treinar entrevista** faz perguntas com base na vaga e dá dicas sobre as respostas. Em **Adaptar meu resumo**, escolha trechos, escreva o que deseja acrescentar e revise a proposta. Apenas **Aceitar** troca o resumo deste documento. A descrição, os links e o treino ficam fora do rascunho. Fechar a janela descarta a sessão.

O teste `npm run test:vacancy` cobre o funcionamento offline e as consultas com respostas simuladas. Veja o [roteiro de validação](docs/Dobli-Roadmap.md).

## Dobli 5.13.1 · Assistente de escrita local

No currículo, escolha **Escrever simples** ou **Responder tocando**. No portfólio, comece por **Escrever do meu jeito**. Toque em **Ver sugestão**. Quando o Dobli reconhecer o relato completo, use **Outra sugestão** para comparar duas formas de dizer o mesmo. A partir de duas atividades diferentes, você também pode alternar entre **Em frase** e **Em tópicos**.

“Recebia mercadoria e ajudava no caixa” pode virar “Recebimento de mercadorias e apoio nas operações de caixa.” A outra opção é “Receber mercadorias e auxiliar nas operações de caixa.” O Dobli distingue prestar apoio de operar o caixa.

O assistente funciona por regras no aparelho. Reconhece 130 atividades em 15 áreas. Quando não consegue organizar o relato inteiro, preserva as palavras e pode ajustar a inicial e a pontuação. Confira o resultado e escolha **Aceitar**, **Editar** ou **Manter original**. Guardar a versão escolhida na biblioteca continua opcional.

## Dobli 5.12.7 · Níveis de habilidade e idioma

Em **Adicionar habilidade** ou **Adicionar idioma**, toque na barra que representa seu nível. Toque de novo para retirar a seleção. O nível é opcional. O editor mantém a escala interna dos registros antigos e mostra seu significado por extenso.

Na prévia, abra **Personalizar** e procure **Níveis de habilidades e idiomas**. Escolha **Barra arredondada**, **Linha fina**, **Com marcador** ou **Por escrito** e confirme em **Aplicar alterações**. A configuração é individual por documento e modelo. As edições antigas preservam o visual original até a escolha de um novo estilo.

A terceira edição dos 113 currículos usa os novos indicadores. Nos modelos de leitura linear, o padrão é mostrar o nível por escrito. O preenchimento livre aceita uma habilidade por linha, por exemplo, “Excel – Avançado”. Sem nível informado, aparece apenas o texto digitado.

## Dobli 5.12.6 · Modelos de currículo

Os 113 currículos ganharam uma segunda edição. Em **Encontrar modelo**, combine categoria, foto, estrutura e paleta ou busque pelo nome da área. Em **Personalizar**, experimente as 36 cores em seis grupos. A opção **Usar cor original** restaura a cor do modelo na prévia. Confirme em **Aplicar alterações** para gravar a escolha.

O catálogo inclui 12 estruturas com recomendações para 15 áreas. As três sugestões levam em conta o objetivo, o espaço para experiências, a foto e os favoritos. A comparação usa os dados que a pessoa já preencheu. A leitura linear facilita a extração de texto, sem garantir compatibilidade com todo sistema de recrutamento.

As definições da segunda edição ficam em `cv-editions.mjs`. A compilação verifica a assinatura das configurações preservadas, contraste de texto, repetição de estruturas e distribuição de cores. Para evoluir um modelo, crie uma edição com número maior e mantenha as versões anteriores. Os documentos continuam usando a edição salva.

Com `CHROMIUM` configurado, execute `npm run test:diversity` para testar recomendações, imagens de PDF em duas escalas, semelhança entre páginas, filtros e exportação A4. Para gerar uma galeria offline com dados fictícios, execute `SHOTS=build/cv-samples.json node test-diversity.mjs && node build-gallery.mjs` após a compilação. A comparação visual automatizada sinaliza pares muito parecidos com esse conteúdo de teste. A revisão em aparelhos reais continua necessária.

## Dobli 5.12.2 · Formatação e validação local

Em **Confira seus dados**, digite um telefone com DDD ou cole um número com código do país. O Dobli organiza os dígitos e indica formatos incompletos. **Ver sugestão** mostra o original junto da proposta de ajuste para nomes, cidades com UF, e-mails e redes. Você pode aceitar, editar ou manter o original. O aplicativo verifica a escrita do endereço. A confirmação de acesso à conta continua separada.

Nos campos de texto, toque em **Formatar**. Selecione uma palavra ou uma linha, aplique negrito, itálico, marcadores ou numeração e confira o resultado em **No documento**. Use **Organizar texto** para revisar espaços, maiúsculas e pontuação. As marcas de edição ficam visíveis no campo de texto e são interpretadas na prévia e na exportação. Fechar a caixa descarta as mudanças pendentes.

Os testes de digitação, exportação com links e modelos estão em `npm run test:smart`. Defina a variável `CHROMIUM` com o caminho do navegador usado pelo Playwright. A versão de teste HTML roda localmente. A publicação web segue no piloto 5.12.1.

## Ciclo 12.2 · Publicação de sites e currículos online · piloto 5.12.7

O [editor web](https://dobli.kavri.site/) tem um piloto para uma conta confirmada. Em **Pronto para mostrar**, abra **Ver link**, escolha o endereço e a validade, revise os dados e defina se deseja uma senha. A confirmação final envia apenas o documento renderizado e os dados de controle da publicação. O QR aponta para o mesmo endereço após uma atualização aprovada.

O HTML local e o modo visitante continuam com a prévia privada, sem envio de arquivos para publicação. Consulte o [roteiro do piloto](docs/Dobli-Publicacao.md) para recuperar rascunhos, conhecer os limites e reproduzir a validação com `npm run test:publication`.

## Ciclo 11 · Sincronização e contas · 5.11.0 em pausa

A base inclui comparação de versões e seleção de campos na sincronização. As validações externas de contas seguem pendentes. A publicação do Ciclo 12 possui confirmação própria e é independente da sincronização.

## Ciclo 10 · Evolução dos modelos · 5.10.1 em teste

O catálogo local tem **113 currículos e 29 portfólios**. Em **Prévia ao vivo**, abra **Novas famílias**. Cada família inclui um currículo, um site e uma referência para o PDF do portfólio.

| Família | Currículo | Portfólio |
| --- | --- | --- |
| Brotar | Formação antes da experiência e linha do tempo | Projetos em destaque e cartões de leitura |
| Ateliê | Foto opcional à direita e títulos em etiquetas | Galeria de abertura e assinatura editorial |
| Meridiano | Perfil em coluna lateral e seções separadas por linhas | Nome em destaque e seções numeradas |

Em **Comparar modelos**, escolha uma alternativa ou retome a última opção vista. **Juntos** mostra os dois visuais. Toque em **A** ou **B** para ampliar. Role os documentos para conferir outras páginas. **Escolher A** troca a prévia. **Manter B** e fechar preservam o modelo atual. O botão **Usar este modelo** continua levando à tela de envio.

As sugestões consideram o objetivo, a área, o volume de texto, as fotos e os favoritos. A busca mostra 12 opções por página. A faixa e a busca usam uma miniatura da primeira folha para os PDFs e uma versão reduzida do site para os portfólios. Confira todas as páginas na prévia antes de exportar.

Para validar o catálogo em Chromium, use `npm run test:models`. Confira a [estrutura das famílias e os limites do teste](docs/Dobli-Roadmap.md).

## Ciclo 09 · Revisão Dobli antes de compartilhar · 5.10.0

Em **Pronto para mostrar**, toque em **Revisar**. O número ao lado indica quantos pontos do conteúdo vale conferir. A mesma revisão fica disponível em **Revisar informações** durante o preenchimento e em **Conferir o PDF** na prévia. Na prévia e na tela de envio, o Dobli também confere o PDF A4.

Toque em um aviso para ir até o campo ou projeto. Use **Revisar de novo** para ver o resultado. Para experimentar a comparação, escreva “Excel, Word, Excel” em Habilidades. Toque em **Comparar versões** e escolha **Aceitar**, **Editar** ou **Manter original**. É possível desfazer uma correção aceita.

Tudo funciona no aparelho. A revisão é opcional e pode deixar passar problemas. Confira também os dados visíveis e as imagens. Para testar, execute `npm run test:review`. Consulte o [roteiro de validação](docs/Dobli-Roadmap.md).

## Escrita e resumo · 5.9.0

Em **Gerar meu Currículo → Responder tocando**, escolha uma área ou procure uma atividade pelo jeito que você fala. Por exemplo, digite “marcava consultas”. A busca encontra **Agendamento de consultas**. Só as atividades que você marcar entram na sugestão. O portfólio oferece o mesmo recurso em **Escrever do meu jeito → Responder tocando**.

Em **Confira seus dados → Montar meu resumo**, escreva uma frase ou escolha informações que já estão no documento. Veja a sugestão, edite ou mantenha o original. Ao aceitar, o texto substitui o resumo desse documento. Para voltar, use **Desfazer**. A janela descarta as edições pendentes ao fechar.

O assistente funciona sem internet. Teste os dois fluxos com `npm run test:assistant` e `npm run test:writing`. Veja os [limites do resumo e do salvamento](docs/Dobli-Roadmap.md).

## Sugestões por objetivo · 5.8.0

Para criar seu primeiro currículo, toque em **Gerar meu Currículo → Buscar meu primeiro emprego**. Informe o nome e avance para as perguntas sobre estudos, projetos e habilidades. A área de interesse é opcional e o texto desse campo aparece junto ao nome.

Em **Confira seus dados → O que quer destacar?**, escolha entre **Primeiro emprego**, **Mudar de área** e **Destacar experiência**. Toque de novo para desmarcar. Uma pergunta leva ao campo ou à opção de adicionar uma ficha. Você decide o que escrever.

Na **Prévia ao vivo → Sugestões**, confira os três modelos e a cor sugerida para o modelo atual. Tocar no nome troca a prévia. Tocar em **Usar** junto da cor altera apenas o modelo atual. É possível desfazer. O objetivo fica no rascunho local e na cópia protegida. Ele fica fora do perfil compartilhado, do PDF, do site e do envio à nuvem.

Execute `npm run test:personalization` com Node 24 e `CHROMIUM` configurado. Consulte o [roadmap](docs/Dobli-Roadmap.md) para ver os testes e as limitações.

## Importação inteligente · 5.7.0 em teste

Abra **Gerar meu Currículo → Tenho um currículo antigo** ou **Gerar meu Portfólio → Enviar meu currículo**. Autorize a leitura de um Word `.docx`, PDF, foto ou TXT. O texto fica no rascunho para conferência. Guardar o arquivo original na biblioteca do aparelho é opcional. Links e sugestões de profissão sem rótulo começam desmarcados.

Em **Organizar meus dados**, confira as possíveis repetições. **Remover repetições** altera somente a proposta e permite desfazer. Quando o texto permite separar os registros, **Separar em fichas** mostra como vão ficar. Corrigir o texto reinicia essa escolha. O documento só recebe os campos marcados após **Aceitar**. Os detalhes e os limites estão no [guia do editor](docs/Dobli-Editor.md).

Com Node 24 e a variável `CHROMIUM` configurada, execute `npm run test:import`. O teste inclui a reabertura offline e a leitura do PDF gerado para conferir o conteúdo aprovado.

## Estabilidade · 5.6.0

Se faltar espaço, mantenha o Dobli aberto, libere espaço sem limpar os dados do aplicativo e toque em **Tentar salvar de novo**. Aguarde **Salvo**. Em caso de conflito, use **Salvar uma cópia de emergência** para preservar a edição sem substituir a versão da outra aba.

A cópia protegida pode incluir o progresso de uma leitura interrompida. Guarde o PDF original para retomar. As alterações ainda em memória podem ser perdidas se o sistema encerrar o processo antes da confirmação. Consulte o [roteiro de testes em celulares](docs/Dobli-Roadmap.md) e o [guia de recuperação](docs/Dobli-Editor.md).

## Interface do ciclo 5.5

A cada abertura, o logo dá lugar à primeira das três boas-vindas. **Continuar** avança uma etapa e **Pular** abre o início. O fluxo é o mesmo com sessão retomada, rascunhos ou redução de movimento. Use `npm run test:welcome` para verificar as pausas sem interação, os toques e a reabertura com um rascunho.

A tela inicial mostra as duas ações de criação. O último rascunho aparece quando há um documento salvo no perfil atual. A barra inferior reúne **Início**, **Meus documentos** e **Ajuda**. Durante a edição, os controles da própria etapa ficam disponíveis.

Na prévia, toque no outro tipo de documento para escolher quais informações aproveitar. A pessoa confirma a criação e seleciona os dados. O original continua na biblioteca. A tela **Pronto para mostrar!** reúne as opções de PDF e WhatsApp. No portfólio, **Salvar meu site** gera o HTML e **Compartilhar meu site** permite informar um endereço. No Android nativo, escolha a pasta de destino para salvar o site ou PDF. Ao abrir a versão HTML em um navegador, confira a pasta de downloads. Se o visualizador de arquivos bloquear o download, abra o Dobli no navegador.

O endereço sugerido a partir do nome vem marcado como prévia. A cópia dessa sugestão exige confirmação e inclui um aviso. Para usar o QR code ou enviar o link pelo WhatsApp, a pessoa precisa informar um endereço HTTPS publicado ou confirmar uma publicação em uma instalação com o serviço configurado. O Dobli verifica o formato do endereço sem consultar o site externo. O endereço informado é guardado no rascunho local e desvinculado ao mudar o conteúdo ou modelo. Remover um endereço externo não apaga o site.

Use `npm run test:finish` com `CHROMIUM` configurado para testar os arquivos gerados, a correspondência entre QR code, cópia e compartilhamento, a retomada do rascunho e a troca de modelo. O teste simula o compartilhamento sem enviar arquivos ou mensagens.

As ilustrações de `assets/poses` vêm das referências fornecidas pelo projeto. O módulo `src/visual.js` usa as rotas do editor e o estado do perfil atual. Os estilos de `src/visual.css` ficam na interface. O ciclo não altera o modelo de armazenamento, o catálogo nem o conteúdo de arquivos exportados.

Para verificar a interface, use Node 24 com `CHROMIUM` apontando para o executável do navegador e rode `npm run test:visual`. O teste percorre as telas sem rede, verifica 320, 360, 390 e 430 px e testa retomada, cancelamento, criação nos dois sentidos, preservação dos dados aprovados, QR code e redução de movimento. Para gerar capturas de revisão em `build/`, use `SHOTS=1 npm run test:visual`.

## Importação e perfil na versão 5.5.3

Ao atualizar um currículo, confira os campos antes de aceitar. O leitor usa os títulos, as datas e a descrição de cada entrada para separar formação, cursos e experiência. Em seções mistas, títulos ambíguos podem precisar de ajuste. Os endereços encontrados no texto e nos links clicáveis do PDF ficam desmarcados para revisão. O aplicativo não acessa esses endereços durante a leitura.

As sugestões de profissão e área consideram o conteúdo aprovado. Digitar muda a marcação da profissão. Tocar de novo desmarca a opção. Se você escolher uma área manualmente, ela será mantida quando trocar de profissão. Abra **Ver mais profissões** ou **Ver mais áreas** para acessar as demais opções.

Em **Prévia ao vivo**, toque em **Modelo atual** para abrir a lista ou escolha uma miniatura. Use **Ajustes** para personalizar o documento. O mascote aparece enquanto o aplicativo monta a prévia. O HTML inclui um gerador local de PDF que roda em segundo plano quando o navegador permite. Ao sair da tela, o aplicativo descarta o cache de miniaturas e de versões de teste dos modelos.

Com `CHROMIUM` configurado, rode `npm run test:profile` para testar um PDF fictício desde a importação até o arquivo final. Use `NO_WORKER=1 npm run test:profile` para simular um navegador que bloqueia o processamento em segundo plano.

## Desempenho das prévias

As ferramentas de PDF e leitura de fotos são iniciadas sob demanda. Em documentos longos, o editor desenha as páginas próximas à tela e libera as demais. A galeria usa imagens menores nas miniaturas e mantém a resolução do documento na prévia principal e na exportação.

Com Node 24 e `CHROMIUM` configurado, execute `npm run test:performance` para testar os 26 portfólios com 12 fotos e um currículo de cinco páginas. Veja [as medições e o roteiro de testes](docs/Dobli-Desempenho.md).

## Recuperação de documentos

Abra o ícone de perfil e toque em **Meus documentos**. Em **Currículos** ou **Portfólios**, use **Baixar cópia** para criar um arquivo editável com senha. Em outro aparelho, toque em **Abrir uma cópia**. O Dobli pede confirmação antes de salvar um documento novo.

<p>
<img src="docs/recuperar.png" width="215" alt="Meus documentos com as opções Abrir uma cópia e Ver lixeira">
<img src="docs/copia-local.png" width="215" alt="Criação de uma cópia local com senha">
<img src="docs/lixeira.png" width="215" alt="Restauração e exclusão definitiva de um currículo na lixeira">
</p>

A lixeira preserva as fotos e o histórico até a exclusão definitiva ou a limpeza do espaço. O [guia do editor](docs/Dobli-Editor.md) explica o que entra no arquivo e como salvar uma edição em conflito. Com Node 24 e `CHROMIUM` configurado, execute `npm run test:recovery` para validar o fluxo offline.

## Movimento dos portfólios

Nos 29 modelos, abra **Personalizar → Movimento do site** e experimente **Suave** ou **Cinema**. Use **Rever** para repetir a entrada. Só **Aplicar alterações** guarda a escolha para aquela versão do modelo no documento. **Original** preserva a experiência anterior. O PDF continua estático.

<p>
<img src="docs/movimento-site.png" width="215" alt="Editor com a opção Cinema selecionada e o botão Rever">
<img src="docs/exemplo-cinema.png" width="215" alt="Site de demonstração com o projeto Flor da manhã">
</p>

O [guia do editor](docs/Dobli-Editor.md) explica os gestos e a redução de movimento. Use `npm run test:site-motion` para verificar a prévia, a exportação e a retomada.

## Galeria de trabalhos

Em **Gerar meu Portfólio → Adicionar fotos dos meus trabalhos → Criar projeto**, escolha fotos e marque **Incluir no documento** antes de salvar. O site permite arrastar o divisor do antes e depois. No PDF, as fotos aparecem lado a lado. Confira o [guia da galeria](docs/Dobli-Editor.md) e use `npm run test:works` para validar a edição e os 29 modelos.

<p>
<img src="docs/projetos.png" width="215" alt="Seleção e ordem dos projetos">
<img src="docs/comparacao-fotos.png" width="215" alt="Configuração da comparação de fotos">
<img src="docs/projetos-site.png" width="215" alt="Exemplo no site exportado">
</p>

## Experiências e Meu Perfil Dobli

Abra **Gerar meu Currículo → Escrever simples → Informar empresa e cargo**. Cadastre cada emprego separadamente. Ao criar o portfólio, use **Escolher informações** para levar só os itens desejados do perfil. Veja o [guia do editor](docs/Dobli-Editor.md) para testar a revisão, a ordenação e a recuperação dos dados.

<p>
<img src="docs/experiencia.png" width="215" alt="Cadastro de uma experiência em andamento">
<img src="docs/experiencias.png" width="215" alt="Lista de experiências com edição e ordenação">
<img src="docs/escolha-perfil.png" width="215" alt="Escolha de um emprego para o portfólio">
</p>

## Assistente de escrita

Escolha **Responder tocando** para montar uma experiência com 130 atividades de 15 áreas. Compare a versão em frase e em tópicos, edite ou mantenha seu texto. O assistente usa regras no aparelho e funciona sem conexão. Veja o [roteiro da etapa 07](docs/Dobli-Roadmap.md) e rode `npm run test:writing` com `CHROMIUM` apontando para o navegador.

<p>
<img src="docs/atividades.png" width="215" alt="Seleção de atividades de beleza no currículo">
<img src="docs/escrita-portfolio.png" width="215" alt="Comparação do texto original com dois tópicos para o portfólio">
</p>

## Atualização de currículo

Em **Confira seus dados**, toque em **Atualizar com outro currículo**. Compare o texto do arquivo com o que já está no rascunho. Marque os campos que quer usar e revise os avisos. A pessoa pode acrescentar experiências ao final ou substituir o texto atual. O arquivo original só vai para a biblioteca se a pessoa marcar essa opção.

<p>
<img src="docs/comparar-dados.png" width="215" alt="Comparação de um telefone e uma experiência com dados do arquivo">
<img src="docs/acrescentar.png" width="215" alt="Experiência selecionada para acrescentar sem substituir a atual">
</p>

### Leitura de fotos e colunas

Em **Tenho um currículo antigo**, autorize a leitura e escolha uma foto. Confira a orientação, use **Girar foto** ou **Aumentar o contraste** se precisar e toque em **Ler foto**. Os ajustes só afetam a cópia usada na leitura. Toque nos trechos destacados para revisar o texto.

Se o Dobli identificar duas colunas e a ordem mudar, compare **Por colunas** com **Ordem original**. Cada opção mantém suas edições em separado. Só a versão visível segue para **Organizar meus dados**. A revisão final permite conferir os campos antes de aceitar. O reconhecimento pode errar e os avisos não identificam todos os erros.

<p>
<img src="docs/foto-leitura.png" width="215" alt="Prévia de uma foto de exemplo com contraste ajustado">
<img src="docs/ordem-leitura.png" width="215" alt="Escolha entre a ordem original e a leitura por colunas">
</p>

Execute `npm run test:reading` com `CHROMIUM` configurado. O teste usa apenas arquivos fictícios, com o navegador sem conexão.

## Sincronização, acessibilidade e painel

Veja o [guia de conexões](docs/Dobli-Conexoes.md). O comando `node build.mjs` gera o editor em `build/index.html` e o painel independente em `build/admin.html`. Apenas o editor entra no aplicativo móvel. O envio de documentos e de diagnósticos começa desligado. Para testar com serviços simulados, execute `npm run test:cycle` com CHROMIUM configurado.

O painel permite criar uma conta, confirmar o e-mail, consultar a permissão de publicação e revisar as mudanças de cada versão. Veja [como autorizar a primeira conta](docs/Dobli-Conexoes.md#primeira-conta-editorial). Use `npm run test:panel` para testar cadastro, revogação de acesso, conflitos e telas de 320 a 1280 px com serviços simulados.

<img src="docs/painel.jpg" width="740" alt="Estúdio de modelos com prévia de um currículo fictício">

## Editor e proteção dos dados

Veja o [guia do editor](docs/Dobli-Editor.md) antes de atualizar um aparelho com rascunhos. A nova versão usa criptografia local. Versões antigas do app não leem os registros após a migração.

<p>
<img src="docs/personalizar.png" width="230" alt="Editor com tamanho de texto e navegação entre folhas">
<img src="docs/ajuste-a4.png" width="230" alt="Exemplo de ajuste de três para duas páginas antes da aprovação">
</p>

Os ajustes são independentes por documento, modelo e versão. Em **Personalizar**, experimente o tamanho de texto e a ordem das sete seções do PDF. Se houver várias folhas, use as setas e **Testar ajuste A4**. Confirme a prévia com **Aplicar alterações** ou feche a janela para descartar.

O comando `npm run test:studio` verifica os controles, a troca de modelo, o recorte da foto, a retomada e a exportação. O comando `npm run test:a4` verifica os currículos com textos fictícios extensos e dois tamanhos de fonte. Use `CHROMIUM` para indicar o executável do navegador.

Na tela de modelos, experimente **Personalizar**, **Sugestões** e **Conferir o PDF**. Com Node 24 e CHROMIUM configurado, use `npm run test:editor` para validar o editor, a importação interrompida e o ciclo da conta com dados fictícios. Para testar os modelos personalizados, execute `DOBLI_CUSTOM=1 node test.mjs` em um shell compatível.

## Rascunhos e perfil

O ícone de pessoa na tela inicial abre **Meu Perfil Dobli**. Salve as informações uma vez e escolha quais usar em cada documento. Os espaços de visitante e de cada conta têm bibliotecas separadas. Os rascunhos antigos permanecem no visitante.

Consulte os [12 itens implementados e o roteiro de validação](docs/Dobli-Estrutura.md). Com Node 24 e `CHROMIUM` configurado, execute `npm run test:workspace`. A variável opcional `DOBLI_PREVIOUS` aponta para o HTML da versão anterior e ativa a verificação de atualização.

<img src="docs/perfil.png" width="240" alt="Perfil, documentos, arquivos e preferências">

Use **Já tenho um código** para concluir o cadastro ou recuperar a senha mesmo depois de fechar o Dobli. Gere as duas mensagens em português com `npm run build:mail` e confira [a prévia e o roteiro de teste](docs/Dobli-Contas.md#e-mails-de-cadastro-e-recuperação). A geração local não altera as mensagens do Supabase.

Confira a [configuração de autenticação](docs/Dobli-Contas.md) antes de liberar login social e recuperação por código.

<img src="docs/cadastro.png" width="240" alt="Cadastro no Dobli">

Veja o [roadmap com critérios de aceite](docs/Dobli-Roadmap.md).

<img src="docs/rascunhos.png" width="240" alt="Continuar um rascunho ou escolher outro documento">

O estado dos documentos usa Zustand. O adaptador do navegador usa IndexedDB e o aplicativo Expo usa SQLite. As mídias ficam separadas do texto. O editor indica quando a transação termina e detecta versões conflitantes.

Para repetir os testes de persistência, configure CHROMIUM e execute `npm run test:local` com Node 24. O teste de interface intercepta as chamadas de autenticação e backup. O teste de SQLite executa o SQL em memória com o driver do Node. A migração das cópias está em [supabase/migrations](supabase/migrations). O cliente contém apenas a chave publicável. A sessão persistente é opcional e o app não salva a senha.

## Testar

Use Node 22 ou 24 e npm. Execute na raiz do repositório.

```sh
npm ci
npm start
```

O projeto usa Expo SDK 54, React Native e uma WebView com o editor incluído no pacote. Use uma versão compatível do Expo Go ou um build de desenvolvimento. Para testar no navegador, abra `build/index.html` após a instalação. O arquivo funciona localmente e inclui as fontes, o mascote, o reconhecimento de texto e a geração de PDFs. Após editar o código em `src`, execute `node build.mjs` e recarregue o app.

### Caminho de exemplo

1. Selecione **Gerar meu Currículo** e **Escrever simples**.
2. Escreva “Loja Horizonte, atendia clientes e mexia no caixa”. Edite ou aceite a sugestão. O tratamento de texto usa regras locais em português.
3. Preencha o nome e escolha uma profissão. Informe apenas as seções que pretende exibir. Para mostrar níveis, use uma linha como “Excel: 4/5”.
4. Revise as redes. Experimente os modelos, amplie a folha e salve o PDF.
5. Na tela inicial, escolha **Gerar meu Portfólio** e toque em **Escolher informações** ou **Usar outro documento** para selecionar os dados. Adicione seus projetos e alterne entre a prévia do site e a versão para impressão.

## O que está implementado

- Word (.docx), PDF com texto, TXT e imagem do currículo. O Tesseract lê imagens e páginas sem texto em português no aparelho. O reconhecimento pode errar nomes e datas. Confira os campos antes de exportar. O limite de importação é de 16 MB. PDFs podem ter até 20 páginas.
- Uma foto de perfil e até 12 imagens de trabalho, inclusive páginas de PDF. A leitura do LinkedIn usa um PDF fornecido pela pessoa. O link informado aparece no documento.
- 113 currículos com prévia em A4. Filtre por categoria e estilo ou escolha pelo nome. A [seleção de 35 novidades e duas revisões](docs/curriculos.md) detalha as adaptações. Começo continua disponível para primeiro emprego. As configurações ficam em [src/models.json](src/models.json) e [src/collections](src/collections).
- O [gerador original](src/pdf.js) continua preservado. O [gerador de personalização](src/pdf-custom.js) aplica os ajustes aprovados. A prévia usa PDF.js. A arquitetura é parametrizada e alguns modelos compartilham estruturas. As proporções são aproximações das imagens de referência. Falta validar a fidelidade individual e imprimir em aparelhos reais.
- 29 opções de portfólio, com 26 estruturas de base e três interpretações em [src/collections](src/collections). O HTML é independente e os dados são escapados. O PDF de portfólio usa uma composição própria, sem animações. O compartilhamento no celular passa pelo menu do sistema.
- A pasta [docs](docs) reúne capturas do editor em uma janela de 390 × 844 pixels. O nome e os trabalhos são fictícios.

## Referências de portfólio

A [lista de Dustin Brett](https://github.com/DustinBrett/developer-portfolios) é um diretório de links. As referências abaixo inspiraram composições originais. O projeto não inclui o código desses sites ou o ambiente completo do daedalOS.

| Modelo | Referência visual | Composição |
| --- | --- | --- |
| Navegação fixa | [Brittany Chiang](https://brittanychiang.com) | Perfil fixo em telas largas e sequência de seções |
| Estúdio | [Sawad](https://sawad.framer.website) | Cartão de perfil e título tipográfico em destaque |
| Caderno | [Lee Robinson](https://leerob.io) | Texto editorial e coluna visual |
| Tela cheia | [Aashir Khan](https://portfolio-n4sn.vercel.app) | Apresentação central e acesso ao restante da página |
| Mesa Dobli | [daedalOS](https://github.com/DustinBrett/daedalOS) | Busca, relógio e janelas móveis com minimizar, ampliar e fechar |

Também há Vitrine Social, Essencial, Editorial, Galeria Visual e Cartão Digital. A nova seleção inclui Estudo de caso, Terminal, Ensaio, Mosaico, Perspectiva e Página única. O Terminal oferece comandos por toque. Perspectiva usa CSS. Os temas representam famílias de composição inspiradas no catálogo. Não existe correspondência individual com os 703 sites.

## Privacidade e publicação

A pessoa autoriza a leitura antes de escolher o arquivo. As fotos passam por uma confirmação e os dados importados são editáveis antes de aceitar. A leitura é local.

Espere o indicador **Salvo**. A cópia na nuvem exige aprovação. O armazenamento local pode ser removido ao limpar os dados do navegador ou desinstalar o app. O compartilhamento nativo cria um arquivo no cache do app. O site exportado inclui os dados visíveis, os projetos e as fotos escolhidas. Confira tudo antes de compartilhar.

Para enviar um site que já está na internet, use **Compartilhar meu site** e informe o endereço HTTPS para criar o QR code localmente. O Dobli não verifica a propriedade ou a disponibilidade desse endereço.

Na compilação local padrão a publicação está desligada. O servidor experimental em `server.mjs` escuta em 127.0.0.1 na porta 8787. Para teste local, execute `node server.mjs` e gere o editor com `EXPO_PUBLIC_DOBLI_URL=http://127.0.0.1:8787 node build.mjs`. Abra o HTML no mesmo computador. A publicação exige um toque explícito, entrega link e QR code e expira em 30 dias. Mantenha o endereço privado de remoção separado do endereço público.

Antes de considerar qualquer uso externo do servidor experimental, use origem exclusiva com HTTPS, autenticação de publicadores, limites por usuário, controle de abuso, política de privacidade e armazenamento persistente. O servidor de teste recebe HTML e não tem contas ou cotas. Nenhum domínio foi configurado por padrão.

## Validação

```sh
npx playwright-core install chromium
npm test
node test-server.mjs
npx expo export --platform all
```

Para usar Chromium já instalado, defina a variável CHROMIUM com o caminho do executável. Os testes geram currículos com dados curtos e longos, verificam coordenadas, conferem o trecho final, exercitam OCR e verificam a largura dos sites a 320, 390 e 1280 pixels. A exportação Expo gera bundles, sem assinatura de APK ou IPA.

## Recursos

O mascote foi fornecido para o projeto Dobli. As licenças das fontes estão em [assets](assets). O app incorpora Inter, Lora, Plus Jakarta Sans, Lucide, PDF.js, pdf-lib, Tesseract.js e os dados de idioma português. Consulte as licenças dos pacotes antes de distribuir.

## Modelos de portfólio

Em **Gerar meu Portfólio**, preencha os dados e abra **Ver modelos**. O seletor mostra os 29 visuais locais pelo nome. A troca preserva as miniaturas e a posição de leitura. A prévia do site permite testar o menu. O PDF é uma versão estática em A4, sem os controles do site.

Veja a [comparação individual](docs/portfolios.md) dos portfólios. Percurso e Órbita são interpretações parciais por falta de capturas do conteúdo carregado. As referências originais permanecem fora do repositório.

Para repetir a verificação, execute `node test-lote.mjs` após instalar o Chromium conforme a seção de validação. O teste gera exemplos fictícios em `build/lote` e verifica larguras, âncoras, menu móvel, janela de imagem e abertura de currículo. O movimento é reduzido durante as capturas para permitir a comparação dos estados finais.

## Interações dos portfólios

![Galeria de demonstração do Dobli](docs/galeria.jpg)

Os 29 modelos de site permitem ampliar o retrato e abrir uma galeria sobre o portfólio. Toque nas setas, deslize horizontalmente ou use as teclas de direção. Para voltar ao conteúdo, use Fechar ou Esc. As transições respeitam a preferência de movimento reduzido. O PDF permanece estático.

Execute `node test-motion.mjs` para verificar os 26 modelos com dados fictícios, retratos, projetos, teclado e movimento reduzido em Chromium. As larguras verificadas são 320, 390, 768 e 1440 pixels. O arquivo de exemplos gerado em build/showroom.json é local.
