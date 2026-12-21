# Dobli · Editor e proteção dos dados

20 de dezembro de 2026 · Versão de teste

## Importar um currículo do Word

1. Escolha **Tenho um currículo antigo** no currículo ou **Enviar meu currículo** no portfólio. Para complementar um rascunho, use **Atualizar com outro currículo**.
2. Marque **Guardar também o original** apenas se quiser ter o arquivo na biblioteca deste aparelho. Autorize a leitura e selecione o arquivo.
3. Confira o texto, toque em **Organizar meus dados** e marque os campos desejados. Links, profissão sem rótulo e experiências sem seção identificada exigem atenção. A leitura não acessa os sites encontrados.
4. Confira os períodos, os avisos de previsão ou validade no passado e os possíveis itens repetidos. A análise compara entradas completas. Um período diferente preserva os dois empregos. Ao acrescentar, o Dobli também compara com o que já está no rascunho. Use **Remover repetições** para revisar o resultado e **Desfazer remoção** para reverter.
5. Se aparecer **Organizar em uma ficha** ou **Separar em fichas**, toque para conferir. Para manter a redação do arquivo, use **Manter como texto**. Se editar o texto, selecione a organização de novo. Confirme em **Aceitar**. O cancelamento conserva o texto lido no rascunho e descarta as alterações da janela.

A leitura local aceita DOCX com texto de até 16 MB, sem senha. Lê parágrafos, tabelas simples, cabeçalhos e rodapés referenciados e links da parte textual. O limite interno é de 6.000 linhas e 220.000 caracteres, com limites adicionais de memória para as partes XML. Documentos antigos `.doc`, imagens embutidas, formatação visual e macros ficam fora da importação. Para uma digitalização, envie a imagem ou um PDF. Se houver colunas complexas, revise a ordem do texto.

O Dobli só sugere fichas de emprego quando identifica rótulos de cargo e empresa. As fichas não completam datas ausentes. Uma seção com entradas ambíguas ou datas inválidas continua como texto para revisão. O rascunho preserva a edição aprovada e o original guardado permanece independente.

## Lixeira e cópias com senha

Abra o ícone de perfil no canto superior direito e entre em **Meus documentos**. Confira se você está no espaço certo. O modo visitante é compartilhado por quem abre o Dobli nessa instalação.

### Recuperar um documento apagado

1. Em **Currículos** ou **Portfólios**, toque em **Mover para a lixeira** e confirme. A lista de documentos ativos deixa de mostrar esse rascunho. Suas fotos e as versões anteriores ficam no aparelho. O envio automático é desligado.
2. Em **Ver lixeira**, confira o nome e a data. Toque em **Restaurar documento** e confirme. Para voltar a sincronizar, ative o envio na conta quando quiser.
3. **Apagar de vez** pede uma confirmação separada e remove o rascunho, as fotos dele e seu histórico local. Arquivos baixados, sites publicados e cópias na nuvem continuam independentes.

A lixeira ocupa espaço e não tem prazo de limpeza automática. Apagar os dados do espaço também apaga a lixeira. Apagar os dados do navegador ou desinstalar o aplicativo pode causar perda dos dados locais. A lixeira só cobre documentos movidos por esta versão em diante.

### Levar um rascunho para outro aparelho

1. Selecione **Currículos** ou **Portfólios** e toque em **Baixar cópia** no documento. Defina uma senha exclusiva de pelo menos 15 caracteres. O Dobli não recupera essa senha. Guarde-a separadamente.
2. Guarde o arquivo `.dobli` em um local de sua confiança. A cópia é privada e inclui os campos, textos em revisão, fotos e projetos atuais, inclusive os ocultos. Ela guarda a edição do modelo e os ajustes. Não inclui o arquivo original da biblioteca, versões anteriores, senha da conta ou autorizações de envio. Se houver uma leitura de PDF interrompida, a cópia inclui o texto parcial e o progresso. Guarde o PDF em separado para continuar no Dobli 5.6 ou mais recente.
3. No destino, abra **Meus documentos → Abrir uma cópia**. Escolha o arquivo, informe a senha e toque em **Ler e conferir**. Verifique o título, o modelo, a quantidade de fotos e o espaço de destino. **Salvar como novo** cria um rascunho independente com o envio desligado. Cancelar mantém o espaço intacto.
4. Confira o rascunho no destino antes de apagar a origem. Se o modelo estiver indisponível, preserve o arquivo e verifique se existe uma atualização do catálogo. A cópia comporta até 24 MB. A tela de exportação volta à prévia, sem repetir a publicação.

Se faltar espaço, mantenha o app aberto. Libere espaço sem apagar os dados do Dobli e toque em **Tentar salvar de novo**. Espere **Salvo neste aparelho**. Se o erro persistir ou houver conflito entre abas, mantenha a edição aberta e toque em **Salvar uma cópia de emergência** no fim da tela. Depois de guardar o arquivo, reabra o Dobli e recupere a cópia como novo documento.

A criação e a leitura usam Web Crypto localmente. O formato 1 usa PBKDF2 com SHA-256 e 600 mil iterações, salt de 16 bytes e AES-GCM com chave de 256 bits e vetor de 12 bytes. Cada exportação gera novos valores aleatórios. A importação valida o formato e usa o catálogo instalado para reconstruir o modelo. Para os testes, execute `npm run test:recovery`, `node test-works.mjs` e `node test-cycle.mjs` com `CHROMIUM` configurado.

## Movimento do site

1. Abra **Gerar meu Portfólio**, preencha seus dados e escolha um modelo. Entre em **Personalizar** e selecione a prévia do site no celular ou no computador.
2. Em **Movimento do site**, escolha **Original** para manter os efeitos do modelo, **Suave** para entradas curtas ou **Cinema** para ver os trabalhos aparecerem em sequência ao rolar. Toque em **Rever** para voltar ao começo da prévia.
3. Amplie uma foto na galeria. Deslize para a esquerda ou a direita para mudar de imagem. Puxe para baixo para fechar. As setas e o teclado continuam disponíveis. O divisor de antes e depois fica na página do projeto.
4. Toque em **Aplicar alterações** para guardar a escolha naquele documento, modelo e versão. Fechar sem aplicar descarta a experiência. Os ajustes podem ser desfeitos e refeitos. Para exportar o site sem animações, marque **Desativar animações no site** e aplique. O PDF é sempre estático.

Nos dois novos modos, o site reduz os efeitos quando o navegador indica economia de dados, até 2 GB de memória ou até dois processadores lógicos. A opção de reduzir movimento do sistema interrompe as animações. A preferência de prévia do editor não altera a configuração de quem abre o site.

Com `CHROMIUM` configurado, execute `npm run test:site-motion`. A suíte usa dados fictícios, compara a saída original dos 26 modelos e verifica gestos, redução de movimento, retomada e correspondência entre prévia e HTML salvo.

## Galeria por projeto

1. Abra **Gerar meu Portfólio → Adicionar fotos dos meus trabalhos → Criar projeto**. Para editar depois, entre em **Trabalhos** na etapa das redes sociais. O perfil também permite criar projetos.
2. Dê um nome ao trabalho e escreva uma descrição se quiser. Toque nas fotos avulsas disponíveis ou em **Adicionar fotos**. O limite é de 12 imagens no total por documento ou perfil. O editor reduz as fotos no aparelho e mantém os arquivos originais fora do projeto.
3. Use as setas para mudar a ordem. Com duas ou mais fotos, marque **Comparar antes e depois**. A primeira imagem fica à esquerda e a segunda à direita. Arraste a divisão ou use as setas do teclado. No PDF as imagens ficam lado a lado, sem animação.
4. Marque **Incluir no documento** para o projeto aparecer na prévia e nas exportações. Toque em **Salvar projeto**. Fechar a janela descarta a edição em aberto. No perfil, confirme também em **Salvar meu perfil**.
5. Na lista, use **Incluir** ou **Selecionado** para mudar a seleção. Excluir um projeto remove o título e a descrição e devolve as fotos à lista de avulsas. Para apagar uma foto, retire-a do projeto, salve e remova a imagem avulsa. A última foto de um projeto só pode ser retirada ao substituir a imagem ou remover o projeto.
6. No perfil, **Escolher informações** permite copiar somente os projetos marcados com suas respectivas fotos. Na visibilidade do portfólio, desmarcar **Projetos** oculta os trabalhos organizados inteiros. Desmarcar **Fotos dos trabalhos** mantém os textos dos projetos selecionados.

Na galeria simples, as fotos confirmadas continuam na prévia como nas versões anteriores. Ao salvar o primeiro projeto, as fotos avulsas ficam fora da exportação. Depois de remover todos os projetos, é possível voltar à galeria simples com uma confirmação. A seleção limita a prévia e os arquivos exportados. A cópia privada e a sincronização, quando autorizadas, incluem o rascunho completo com os trabalhos desmarcados. Evite abrir documentos novos em versões antigas que desconhecem essa seleção.

Com `CHROMIUM` configurado, execute `npm run test:works`. A verificação usa imagens fictícias em um navegador sem rede. Os testes de modelos comparam a saída dos sites antigos com o gerador preservado, exercitam a comparação nos 26 modelos e conferem os PDFs. O resultado depende do tamanho das fotos e dos textos de cada pessoa. Confira a prévia antes de usar o arquivo.

## Experiências e perfil

1. Em **Gerar meu Currículo → Escrever simples → Informar empresa e cargo**, informe o que souber. Para um trabalho em andamento, marque **Ainda trabalho aqui**. As datas aceitam ano ou mês e ano.
2. Use **Melhorar meu texto** para revisar a descrição no aparelho. Escolha **Aceitar**, **Editar** e depois **Aceitar**, ou **Manter original**. O botão **Salvar experiência** confirma o item. Fechar a janela descarta as alterações ainda abertas.
3. No formulário de dados, adicione outra experiência. As setas mudam a ordem. **Ordenar por data** aparece quando há uma ordem alternativa. Confira a lista antes de aplicar. Trabalhos atuais vêm primeiro, seguidos pelos demais por data de início decrescente. Textos sem data preenchida nos campos mantêm a posição.
4. Para um texto antigo, toque em **Completar com empresa e cargo**. O texto todo entra na descrição de uma experiência. Se houver vários vínculos no mesmo bloco, separe os trechos manualmente. Revise antes de salvar. A opção **Adicionar experiência** preserva o texto antigo como um item separado.
5. Em **Revisar e salvar no meu perfil**, confira as informações e confirme o salvamento. Na criação de outro documento, use **Escolher informações** e marque só o que deseja levar. Ao atualizar o perfil, confira os documentos selecionados. A atualização compara cada seção completa com a versão anterior. Um portfólio com apenas parte das experiências conserva sua seleção.
6. Formação, cursos, certificados, habilidades e idiomas também têm itens individuais. Para idiomas e habilidades, o nível de 1 a 5 é opcional. Toque no número escolhido outra vez para retirar o nível.

Os modelos usam o texto visível. Os campos de edição ficam no rascunho e no perfil salvo. Cópias e sincronização autorizadas preservam os itens compatíveis com o texto. Os registros internos ficam de fora do site e da impressão.

Com a variável `CHROMIUM` apontando para o navegador, execute `npm run test:records`. Para testar uma atualização, informe também `PREVIOUS_DOBLI_HTML` com o caminho do HTML anterior. O teste troca somente uma cópia temporária no mesmo endereço. Ele reabre o rascunho, verifica o cancelamento, compara os textos exportados e confere a seleção de dados sem rede. O HTML avulso depende do armazenamento do navegador. Abrir um arquivo em outro endereço pode usar outro espaço de dados.

## Como experimentar

1. Abra um currículo ou portfólio e avance até a escolha do modelo. Use **Sugestões** para conhecer três opções e ver por que elas foram selecionadas.
2. Toque em **Personalizar**. Experimente a cor, a tipografia e o espaçamento. No PDF, use os botões de tamanho para ajustar o corpo do texto de 9,5 a 13 pontos, de meio em meio ponto. O tamanho do título e dos cabeçalhos continua definido pela estrutura do modelo. Use as setas para percorrer as folhas e a lupa para ampliar a folha atual.
3. Se houver foto, ajuste o enquadramento. Em **Ordem das seções no PDF**, arraste pela alça ou use as setas. Para o portfólio, alterne entre celular, computador e impressão.
4. **Aplicar alterações** confirma o que está na prévia. Fechar a janela descarta os ajustes pendentes. **Desfazer** e **Refazer** permitem rever as últimas edições enquanto o documento continuar aberto.
5. Use **Conferir o PDF** antes de baixar. Confira visualmente as fotos, as informações e a disposição dos blocos. Uma verificação automática de texto também é executada antes da exportação do PDF.

## Ajustes por modelo e versão

Em cada documento, o Dobli guarda os ajustes por modelo e versão. Um rascunho anterior mantém a configuração que já usava como base. Você pode aplicar outra configuração só ao modelo em uso. O recorte guarda as posições de enquadramento sem gravar uma nova foto por modelo. Se a foto já foi recortada em uma versão anterior, o arquivo original precisa ser selecionado de novo para recuperar as bordas.

As sete seções do PDF são contato, resumo, experiência, formação e cursos, projetos, habilidades e idiomas. Nas estruturas com duas colunas, cada seção se move dentro da própria coluna. Seções vazias continuam disponíveis para ordenar, mas só aparecem no documento depois de preenchidas.

Quando o PDF tem mais de uma folha, **Testar ajuste A4** experimenta primeiro o espaçamento compacto. Se necessário, reduz o corpo do texto em passos de meio ponto, com redução máxima de 1,5 ponto e mínimo de 9,5 pontos. O teste para na primeira opção com menos folhas e sem alertas de margem ou sobreposição. Confira as imagens e o texto na prévia. **Desfazer ajuste A4** volta à configuração anterior enquanto você experimenta. O botão **Aplicar alterações** confirma o resultado. Sem redução, o teste mantém o formato escolhido.

No portfólio, selecione **PDF em A4** para usar os controles de impressão. Tamanho em pontos e ordem de seções são específicos do PDF. Cor, fonte, espaçamento, formato da foto e enquadramento podem afetar também a página do site. A opção de reduzir animações afeta o site.

## Atualizar preservando os rascunhos

Antes de trocar de versão, guarde uma cópia dos documentos importantes. Para abrir o HTML, use o mesmo navegador, perfil e local do arquivo anterior. A disponibilidade de armazenamento em arquivos locais varia por navegador. Evite janelas anônimas. Feche abas antigas do Dobli e mantenha o navegador aberto até o fim da atualização.

Na primeira abertura de cada espaço, os registros anteriores passam para o formato protegido. Uma edição antiga do aplicativo não lê esses registros após a migração. Não apague os dados do navegador, o armazenamento do aplicativo ou as chaves locais. A cópia de um PDF ou site serve para leitura, sem todas as informações de edição.

## Recursos implementados

| Item | Uso e limites |
|---|---|
| 13 · Dados locais | O conteúdo dos registros e mídias usa AES-GCM. A chave do navegador fica no IndexedDB em formato não exportável. No aplicativo, as chaves ficam no SecureStore. Identificadores e números de versão continuam disponíveis para o controle de gravações simultâneas. O visitante ainda compartilha a mesma instalação com quem abre o aplicativo. |
| 14 · Sessão | Na tela da conta, **Manter minha conta conectada** exige confirmação. O app guarda o token de renovação protegido e consulta o servidor ao reabrir. Sem conexão ou se a retomada falhar, abre o visitante. **Sair da conta** cancela a opção. |
| 15 · Exclusão | Em **Minha conta e cópias**, a exclusão pede confirmação, a palavra EXCLUIR e autenticação há menos de cinco minutos. A função ativa no Supabase considera somente o usuário autenticado. Após confirmação do servidor, o app limpa o espaço local dessa conta. Arquivos exportados, outras instalações e sites independentes exigem remoção separada. |
| 16 · Cópia do perfil | Salve um perfil no espaço da conta. **Fazer cópia do meu perfil** envia os campos, a foto e a galeria após autorização. Cada cópia tem limite de 8 MB. Ao restaurar, revise e confirme antes de substituir o perfil. Rascunhos, originais e textos avulsos da biblioteca são independentes. |
| 18 · Desfazer e refazer | Até 30 alterações locais por edição aberta. A digitação contínua é agrupada. Envios, exclusões de conta e publicações ficam fora desse controle. |
| 19 · Histórico | Ao voltar a editar um rascunho, até três estados anteriores ficam disponíveis com as respectivas fotos, modelo e ajustes. A restauração cria outro documento. Versões criadas antes deste recurso usam as fotos atuais. |
| 20 · Personalização | Cores, fontes, espaçamento, recorte e formato da foto, tamanho do texto e ordem das sete seções do PDF e opção de desativar animações do site. A estrutura de cada modelo determina onde a foto aparece. Restaurar o visual original não recupera uma foto já recortada. Para isso, use Desfazer ou uma versão salva. |
| 21 · Ajustar ao A4 | Compara a paginação normal e a compacta. A opção compacta é usada quando reduz o número de páginas. Textos extensos podem continuar em várias folhas. |
| 22 · Revisão | Verifica formato da página, margens do texto, possíveis sobreposições e final com pouco texto. A conferência de fotos, conteúdo e fidelidade visual continua necessária. |
| 23 · Recomendações | Seleção local com base na área, no tamanho da experiência, nas fotos, na galeria e nos favoritos. A escolha depende do toque da pessoa. |
| 24 · Imagens | As cópias de trabalho passam por redução de tamanho e compressão adaptativa. O original autorizado permanece separado. |
| 25 · Importação | Na leitura de um currículo em PDF, o progresso é salvo por página. Para continuar, escolha o mesmo PDF. O app confere o arquivo antes de aproveitar o texto já lido. Imagens avulsas e TXT são lidos de uma vez. |

## Verificações

- Foram verificadas 499 páginas na configuração original e 454 páginas em uma configuração personalizada dos 110 modelos de currículo. Foram usados textos curtos e longos de teste.
- Foram verificadas 78 combinações de tamanho de tela e portfólio, com testes de movimento nos 26 modelos.
- Os testes de navegador cobriram migração de rascunho, criptografia dos registros, conflitos entre abas, desfazer e refazer, recuperação de foto, interrupção e retomada de PDF, privacidade no HTML baixado e ajustes de modelo.
- Os testes de conta e exclusão usaram respostas simuladas. A instalação da função no projeto foi conferida sem excluir uma conta real. O envio de e-mails, a autenticação social e os testes com pessoas e aparelhos reais permanecem pendentes.
- Os pacotes de Android e iOS foram gerados pelo Expo. O recurso nativo de armazenamento seguro exige uma compilação que inclua a nova dependência.

A [atualização de conexões](Dobli-Conexoes.md) adiciona a sincronização opcional do item 17. As cópias manuais continuam separadas.
