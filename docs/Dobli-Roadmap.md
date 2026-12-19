# Dobli · Roadmap de desenvolvimento

**19 de dezembro de 2026**
Objetivo da versão atual — continuar um currículo ou portfólio no mesmo aparelho sem depender de conexão ou cadastro.

Veja a [entrega dos 12 itens internos](Dobli-Estrutura.md) para conferir o perfil, os espaços locais, as versões de modelos e o roteiro de testes.

## O que já pode ser testado

| Etapa | Entrega | Critério de aceite |
|---|---|---|
| 01 · Arquitetura | Editor com módulos de catálogo, estado, armazenamento e nuvem | Uma edição local funciona sem chamar serviços externos. |
| 02 · Salvamento | SQLite no aplicativo e IndexedDB no navegador | Após a indicação “Salvo”, fechar e reabrir mantém o conteúdo. A galeria só é regravada quando muda. |
| 03 · Rascunhos | Retomada da etapa, seleção de modelo, filtros e versões | Uma sugestão pendente continua pendente. Uma edição concorrente em outra aba gera aviso. |
| 04 · Perfil e documentos | Perfil independente, arquivos, certificados, textos aprovados e atualização seletiva de documentos | Nenhum campo é transferido até a pessoa escolher e confirmar. O original permanece separado. |
| 05 · Modelos | 110 currículos e 26 portfólios com favoritos, recentes, filtros, comparação e preservação da primeira edição | A comparação mostra dois sites ou a primeira folha de cada PDF. A configuração de impressão fica no rascunho. |

O [guia do editor](Dobli-Editor.md) cobre os itens 13 a 16 e 18 a 25. O histórico local preserva até três estados anteriores com fotos ao reabrir e editar um documento. Versões anteriores à atualização usam as fotos atuais. O [guia de conexões](Dobli-Conexoes.md) cobre os itens 17 e 26 a 29. O envio automático é opcional por item e o recebimento exige confirmação. Os testes entre aparelhos foram simulados.

## Próximas entregas em ordem de prioridade

| Etapa | Estado e próxima decisão | Como validar |
|---|---|---|
| 06 · Conta e backup | Projeto Supabase ativo em São Paulo. Cadastro, login e cópias manuais implementados. Confirmação, recuperação por código e login social implementados no editor. Faltam homologação e configuração externa dos provedores. | Usar duas contas de teste e dois aparelhos. Confirmar isolamento, exclusão e restauração. Validar conflitos e retomada offline em aparelhos físicos. |
| 07 · Assistente de escrita | Sugestões locais disponíveis. Integrar IA por um servidor com controle de custo e consentimento para cada envio. | Testar profissões, datas e empresas ausentes. Rejeitar qualquer fato novo. Manter Aceitar e Editar. |
| 08 · Sites públicos | HTML, PDF, QR de endereço existente e servidor de teste disponíveis. Definir domínio e hospedagem. | Testar prévia, aprovação, publicação, remoção e expiração em ambiente separado. |
| 09 · Catálogo contínuo | Painel de variações e instalação sob confirmação implementados. Aprovar a primeira conta editorial. Comparar cada nova referência e registrar o que foi adaptado. Preservar os identificadores existentes. | Manter versões anteriores do renderizador quando houver mudanças incompatíveis. Validar textos extensos e impressão em A4. |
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
- A simulação dos fluxos de nuvem não substitui o teste com uma caixa de e-mail real. Nenhum site foi publicado.
