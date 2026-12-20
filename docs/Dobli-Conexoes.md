# Dobli • Guia de conexões

19 de dezembro de 2026

## Abrir com segurança

Use **Dobli-Conexoes.html** para criar currículos e portfólios. Use **Dobli-Painel.html** para preparar variações de modelos com dados fictícios. Baixe os arquivos e abra no navegador. O painel funciona separado do editor.

Se já tem rascunhos, mantenha o arquivo anterior e faça uma cópia dos documentos importantes antes de atualizar. Use o mesmo navegador, perfil e endereço. Alguns navegadores separam os dados de cada arquivo local. Uma aba anônima pode perder tudo ao fechar. No aplicativo instalado, os dados locais ficam no espaço do aplicativo.

## 17 • Continuar em outro aparelho

1. No ícone de pessoa, entre com uma conta de e-mail confirmado. Verifique se o documento ou perfil foi salvo no espaço dessa conta. O visitante tem um espaço separado.
2. Abra **Minha conta e cópias** e toque em **Sincronizar aparelhos**. Selecione **Ativar e enviar** em cada item desejado. Confira o conteúdo do aviso antes de confirmar.
3. Edite o documento. O Dobli salva primeiro no aparelho. Com o app aberto, o envio acontece depois de uma pausa na edição. Ao recuperar a conexão ou reabrir a conta, o app tenta enviar mudanças pendentes. **Salvo neste aparelho** confirma apenas a gravação local.
4. No segundo aparelho, entre na mesma conta e abra **Sincronizar aparelhos**. Toque em **Trazer para o aparelho**. Ative o envio separadamente se quiser editar também a partir dele.
5. Se aparecer **Versões diferentes**, consulte as datas. Para conservar os dois documentos, toque em **Trazer como cópia**. Ao usar a versão da nuvem no lugar de um documento, a anterior fica como cópia local. Para o perfil, confira as diferenças antes de substituir. O perfil é único.
6. **Pausar envio** interrompe as próximas atualizações naquele aparelho. **Excluir da nuvem** remove a versão sincronizada. As cópias manuais são independentes.

O limite é de 8 MB por item. O envio inclui os campos preenchidos, inclusive os ocultos no site, texto livre, configuração de modelo e fotos atuais e futuras do item autorizado. O arquivo original, o histórico, a sugestão pendente e a leitura de importação ainda em revisão ficam de fora. O conteúdo sincronizado fica em tabelas com acesso por conta no Supabase. A criptografia local do aparelho não é criptografia de ponta a ponta da nuvem.

## 26 • Acessibilidade

No ícone de pessoa, escolha **Privacidade e preferências**. Ajuste o tamanho do texto, o contraste e o movimento. Ao ativar a leitura, toque em **Ouvir orientações** nas etapas do editor. A voz lê instruções curtas e pode ser interrompida. O navegador precisa de uma voz local em português. O aplicativo usa o serviço de voz do aparelho. As instruções não contêm dados do documento.

## 27 e 28 • Catálogo e painel

O painel parte dos 110 currículos e 26 portfólios existentes. Escolha uma estrutura, nome, cor, fonte e espaçamento. Nos portfólios, confira também o movimento e o PDF. **Guardar** salva um rascunho por tipo neste navegador. **Reabrir** recupera o rascunho.

### Primeira conta editorial

1. No painel, use **Entrar no painel** com sua conta Dobli ou toque em **Criar conta**. Confirme o e-mail pelo link recebido ou digite o código, se houver. O cadastro usa as mesmas regras de senha do editor. A recuperação por código depende da [configuração dos e-mails](Dobli-Contas.md).
2. A conta confirmada começa com acesso para visualizar. Abra **Como pedir autorização?** e use **Copiar ID**. Envie somente o identificador ao responsável pelo projeto por um canal privado. O botão só copia o ID. O painel não envia pedidos nem concede acesso.
3. A aprovação é manual. O responsável confere a identidade e a confirmação de e-mail antes de autorizar a conta no servidor. Não coloque chaves administrativas no HTML. Toque em **Verificar acesso** para consultar a permissão sem sair. A sessão do painel fica em memória.
4. Em **Sair do painel**, a autorização e a revisão dessa sessão são descartadas. O rascunho do modelo continua no navegador e pode ser aberto por quem usar o mesmo perfil local. Evite dados pessoais nos nomes.

### Conferência e publicação

- Use **Consultar catálogo** para obter as versões disponíveis. Se outra pessoa tiver publicado uma alteração, você pode cancelar, guardar o rascunho e consultar de novo. **Reabrir** oferece recuperar um rascunho desatualizado como modelo novo, sem alterar a edição publicada.
- Para um currículo, confira o PDF A4. Para um portfólio, confira tanto o site quanto o PDF. Use **Ver PDF** ou **Ver site** para alternar. No celular, os botões junto à prévia permitem conferir e voltar à revisão. Ao alterar um ajuste, confira de novo.
- **Publicar versão** abre o resumo. A primeira edição mostra a configuração completa. Nas atualizações aparecem os valores anteriores e os novos apenas para o que mudou. Use **Cancelar** para voltar. Uma versão idêntica permanece bloqueada.
- A confirmação consulta novamente a permissão e o servidor verifica autorização e versão antes de gravar. Se o resultado for incerto, consulte o catálogo antes de repetir a operação e confira se a edição já existe.

No app, toque em **Privacidade e preferências → Atualizar modelos**. Confira o total e confirme a instalação. Os modelos instalados ficam disponíveis offline. Um documento salvo preserva sua edição. Se faltar uma versão em outro aparelho, atualize os modelos antes de baixar o documento.

O painel distribui variações das estruturas existentes. Uma composição, interação ou animação inteiramente nova ainda requer desenvolvimento e aprovação de referência. Nenhuma edição foi publicada neste ciclo.

## 29 • Diagnóstico opcional

**Permitir envio de erros** fica desligado inicialmente. Ao ativar, o editor envia tipos predefinidos de falha, horário, identificador do evento e informações técnicas do SDK. O serviço recebe o IP da conexão. O evento não inclui dados da conta, conteúdo do documento, fotos, mensagens de exceção originais ou gravação de tela. Desative pela mesma tela.

O projeto recebeu [um erro fictício](https://stevensorg.sentry.io/issues/DOBLI-APP-1). O envio direto do navegador de teste falhou. O mesmo evento filtrado foi reenviado pelo terminal e localizado no Sentry. O diagnóstico cobre o JavaScript do editor. Falhas nativas do Android e iOS ficam fora dessa cobertura.

## Verificações e próximos testes

Foram conferidos no Supabase as permissões e o estado das tabelas. Os testes de navegadores simularam autenticação, troca de versões entre aparelhos, publicação, leitura em voz alta e respostas de rede. O teste de atualização usou a edição anterior do editor. Para repetir no projeto, use Node 24 e defina CHROMIUM com o caminho do navegador.

- npm run test:workspace
- npm run test:editor
- npm run test:cycle
- npm run test:panel

Próxima validação com contas de teste confirmadas em dois aparelhos físicos, incluindo perda de conexão, retomada, isolamento entre contas, leitores de tela e envio direto do diagnóstico. Os pacotes exportados pelo Expo ainda precisam de compilação e assinatura para instalação nas lojas.
