# Dobli · Contas e acesso às cópias

O editor funciona sem conta. O cadastro é necessário para cópias privadas em outros dispositivos. Entrar com LinkedIn não importa o currículo. A associação de um provedor a uma conta aberta exige confirmação.

## Configuração antes de liberar

1. No [Supabase Auth](https://supabase.com/dashboard/project/bqyfkginaeyrnwtrlbwu/auth/providers), ative o provedor de e-mail e a confirmação de endereço. Configure o mínimo de 15 caracteres também no servidor. O cadastro pelo aplicativo fica indisponível se o serviço não confirmar que a verificação está ativa.
2. Configure o [envio de e-mails pelo Resend](#envio-de-e-mails-pelo-resend). Em [modelos de e-mail](https://supabase.com/dashboard/project/bqyfkginaeyrnwtrlbwu/auth/templates), inclua o código de uso único nas mensagens de confirmação e recuperação. A recuperação dentro do app depende desse código. Verifique a configuração SMTP e os limites de envio antes de testar com pessoas fora da equipe.
3. Nas [URLs de retorno](https://supabase.com/dashboard/project/bqyfkginaeyrnwtrlbwu/auth/url-configuration), cadastre o endereço HTTPS exato do editor, com seu caminho, e `dobli://auth/callback` para a versão instalada. Não use curingas em produção. O HTML aberto diretamente por arquivo local não oferece login social.
4. No [Google Cloud](https://console.cloud.google.com/auth/clients), configure a tela de consentimento e crie o cliente OAuth para aplicação web. No [LinkedIn Developers](https://www.linkedin.com/developers/apps), configure o produto Sign In with LinkedIn using OpenID Connect. Use o retorno do Supabase indicado abaixo em ambos os provedores.
5. Insira os IDs e segredos dos clientes somente nos respectivos provedores no painel do Supabase. Habilite a vinculação manual para contas já conectadas. O Supabase também pode associar identidades automaticamente pelo endereço verificado. Confira essa política antes do lançamento.
6. Gere uma nova compilação nativa após a alteração do esquema de URL. Use uma instalação de desenvolvimento ou produção com navegador do sistema. O Expo Go não registra o esquema próprio do Dobli.

**Retorno dos provedores para o Supabase**

```
https://bqyfkginaeyrnwtrlbwu.supabase.co/auth/v1/callback
```

## Envio de e-mails pelo Resend

O painel do projeto Dobli no plano gratuito exige SMTP próprio para editar o assunto e o conteúdo das mensagens. O serviço padrão do Supabase serve para testes com endereços da equipe. Gerar a prévia local não ativa o envio por código.

1. Use uma conta do Resend com acesso a um domínio do Dobli. Em [Domains](https://resend.com/domains), adicione o domínio ou um subdomínio dedicado ao envio. Copie os registros de envio exibidos pelo Resend para a zona DNS correta. Preserve os registros de recebimento das caixas existentes. Aguarde a verificação do remetente.
2. Crie uma chave de envio restrita ao domínio verificado. No [SMTP do projeto Dobli](https://supabase.com/dashboard/project/bqyfkginaeyrnwtrlbwu/auth/smtp), use os campos abaixo. Guarde a chave somente no serviço responsável pelo envio. Não inclua a chave no app, no HTML, no repositório ou em mensagens.
3. Após configurar o SMTP, atualize os dois modelos e homologue a entrega. Se houver falha, recupere a configuração anterior e verifique se os testes da equipe voltaram a funcionar.

| Campo | Valor |
|---|---|
| Nome | Dobli |
| Remetente | `naoresponda@` seguido do domínio verificado |
| Servidor | `smtp.resend.com` |
| Porta | `465` |
| Usuário | `resend` |
| Senha SMTP | Chave de envio do Resend |

O endereço de administração do projeto não entra nesses campos. Cada mensagem vai para o endereço informado no cadastro ou na recuperação. O serviço de envio não cria caixas de entrada para atendimento.

[Integração oficial do Resend](https://resend.com/docs/send-with-supabase-smtp) · [Verificação do domínio](https://resend.com/docs/dashboard/domains/introduction) · [Serviço de e-mail do Supabase](https://supabase.com/docs/guides/auth/auth-smtp)

## E-mails de cadastro e recuperação

No editor ou no painel, escolha **Já tenho um código** para retomar uma solicitação. Escolha **Confirmar meu cadastro** ou **Recuperar minha senha** de acordo com o assunto da mensagem. Informe o endereço e o código mais recente. Escolher o fluxo não dispara outro e-mail. Para pedir uma nova mensagem, use **Reenviar código**. Se já abriu o link de confirmação de uma mensagem antiga, tente entrar com e-mail e senha antes de reenviar.

### Preparar e revisar

1. Execute `npm run build:mail`. Abra `build/mail/preview.html` no navegador. As duas mensagens usam um código de exemplo apenas na prévia. A página não atualiza o servidor.
2. A fonte dos textos e assuntos é [messages.json](../supabase/templates/messages.json). O gerador [build-mail.mjs](../build-mail.mjs) coloca um único `{{ .Token }}` na mensagem. O e-mail não contém links, scripts ou imagens externas. A ilustração original acompanha o formulário no app.
3. O comando `npm run test:mail` com CHROMIUM definido valida o HTML, o campo único, a retomada, o tratamento de erro e a distinção entre cadastro e recuperação. O navegador intercepta a rede durante os testes.

### Ativar após aprovação

Guarde os assuntos e os conteúdos anteriores do projeto. Nos [modelos do Supabase](https://supabase.com/dashboard/project/bqyfkginaeyrnwtrlbwu/auth/templates), aplique apenas os pares aprovados. Confira a prévia antes de salvar.

| Mensagem | Assunto | Corpo gerado |
|---|---|---|
| Confirm signup | Confirme seu e-mail no Dobli | `build/mail/confirmation.html` |
| Reset password | Seu código para recuperar a senha do Dobli | `build/mail/recovery.html` |

A mudança afeta novos envios. Mantenha a confirmação de e-mail ativa. Não substitua o marcador pelo número de demonstração. A configuração das URLs de retorno continua necessária para outros fluxos, como o login social. Para desfazer, restaure os dois pares salvos anteriormente.

Para homologar, use uma conta de teste e uma caixa de entrada autorizada. Confirme o cadastro no celular e teste a redefinição de senha em separado. Confira a entrega no spam, a retomada após fechar a tela, a recusa de um código já usado e o login com a nova senha. Não registre os códigos reais nas capturas de tela.

## Controles e testes

- A validação de formato não comprova que a caixa existe. O serviço confirma a posse do e-mail. Uma política restritiva também exige confirmação no banco para ler, inserir ou excluir cópias.
- O medidor de senhas usa dicionários locais e padrões previsíveis. A regra do app exige pelo menos 15 caracteres e aceita até 72 bytes. O login continua aceitando senhas antigas. A avaliação local não consulta listas de credenciais vazadas.
- A sessão fica em memória por padrão. A opção de permanecer conectado grava o token de renovação protegido no aparelho. O aplicativo não grava senhas, códigos ou tokens nos documentos. A recuperação encerra sessões pelo Supabase após a troca de senha.
- Execute `npm run test:auth` e `npm run test:local` com CHROMIUM configurado. Os testes de conta interceptam a rede. Para homologação, valide entrega, código vencido, entrada com os dois provedores, cancelamento, associação somente à conta correta e isolamento entre contas em aparelhos reais.

## Referências

[Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) · [LinkedIn](https://supabase.com/docs/guides/auth/social-sign-in/auth-linkedin) · [Vinculação](https://supabase.com/docs/guides/auth/auth-identity-linking) · [E-mails](https://supabase.com/docs/guides/auth/auth-email-templates) · [Senhas](https://supabase.com/docs/guides/auth/password-security)


## Exclusão de conta

A função `delete-account` está em `supabase/functions/delete-account`. Ela verifica o usuário e a autenticação recente e não aceita um identificador de terceiro como alvo. A relação de propriedade em `dobli_backups` usa exclusão em cascata. O aplicativo pede confirmação explícita e limpa o espaço local após receber a resposta de sucesso. A chave administrativa fica apenas no servidor.

Teste o fluxo com `node test-account-life.mjs` após a compilação. O teste usa serviços simulados. A homologação com uma conta real descartável exige autorização específica.
