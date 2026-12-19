# Dobli · Editor e proteção dos dados

19 de dezembro de 2026 · Versão de teste

## Como experimentar

1. Abra um currículo ou portfólio e avance até a escolha do modelo. Use **Sugestões** para conhecer três opções e ver por que elas foram selecionadas.
2. Toque em **Personalizar**. Experimente a cor, a tipografia e o espaçamento. Na prévia do PDF, a lupa amplia a primeira folha. Para ver todas as páginas, volte à prévia do editor.
3. Se houver foto, ajuste o enquadramento. Em **Ordem das seções no PDF**, arraste pela alça ou use as setas. Para o portfólio, alterne entre celular, computador e impressão.
4. **Aplicar alterações** confirma o que está na prévia. Fechar a janela descarta os ajustes pendentes. **Desfazer** e **Refazer** permitem rever as últimas edições enquanto o documento continuar aberto.
5. Use **Conferir o PDF** antes de baixar. Confira visualmente as fotos, as informações e a disposição dos blocos. Uma verificação automática de texto também é executada antes da exportação do PDF.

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
| 20 · Personalização | Cores, fontes, espaçamento, recorte e formato da foto, ordem das seções principais do PDF e opção de desativar animações do site. A estrutura de cada modelo determina onde a foto aparece. Restaurar o visual original não recupera uma foto já recortada. Para isso, use Desfazer ou uma versão salva. |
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
