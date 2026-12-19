# Dobli · Contas e acesso às cópias

O editor funciona sem conta. O cadastro é necessário para cópias privadas em outros dispositivos. Entrar com LinkedIn não importa o currículo. A associação de um provedor a uma conta aberta exige confirmação.

## Configuração antes de liberar

1. No [Supabase Auth](https://supabase.com/dashboard/project/bqyfkginaeyrnwtrlbwu/auth/providers), ative o provedor de e-mail e a confirmação de endereço. Configure o mínimo de 15 caracteres também no servidor. O cadastro pelo aplicativo fica indisponível se o serviço não confirmar que a verificação está ativa.
2. Em [modelos de e-mail](https://supabase.com/dashboard/project/bqyfkginaeyrnwtrlbwu/auth/templates), inclua o código de uso único nas mensagens de confirmação e recuperação. A recuperação dentro do app depende desse código. Verifique a configuração SMTP e os limites de envio antes de testar com pessoas fora da equipe.
3. Nas [URLs de retorno](https://supabase.com/dashboard/project/bqyfkginaeyrnwtrlbwu/auth/url-configuration), cadastre o endereço HTTPS exato do editor, com seu caminho, e `dobli://auth/callback` para a versão instalada. Não use curingas em produção. O HTML aberto diretamente por arquivo local não oferece login social.
4. No [Google Cloud](https://console.cloud.google.com/auth/clients), configure a tela de consentimento e crie o cliente OAuth para aplicação web. No [LinkedIn Developers](https://www.linkedin.com/developers/apps), configure o produto Sign In with LinkedIn using OpenID Connect. Use o retorno do Supabase indicado abaixo em ambos os provedores.
5. Insira os IDs e segredos dos clientes somente nos respectivos provedores no painel do Supabase. Habilite a vinculação manual para contas já conectadas. O Supabase também pode associar identidades automaticamente pelo endereço verificado. Confira essa política antes do lançamento.
6. Gere uma nova compilação nativa após a alteração do esquema de URL. Use uma instalação de desenvolvimento ou produção com navegador do sistema. O Expo Go não registra o esquema próprio do Dobli.

**Retorno dos provedores para o Supabase**

```
https://bqyfkginaeyrnwtrlbwu.supabase.co/auth/v1/callback
```

**Mensagem de confirmação**

```html
<h2>Confirme seu e-mail no Dobli</h2>
<p>Digite este código no aplicativo para concluir seu cadastro.</p>
<p><strong>{{ .Token }}</strong></p>
<p>Se você não fez o pedido, ignore esta mensagem. Não compartilhe o código.</p>
```

**Mensagem de recuperação**

```html
<h2>Redefina sua senha no Dobli</h2>
<p>Use este código no aplicativo para escolher outra senha.</p>
<p><strong>{{ .Token }}</strong></p>
<p>Se você não fez o pedido, ignore esta mensagem. Não compartilhe o código.</p>
```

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
