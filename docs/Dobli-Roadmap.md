# Dobli · Roadmap de desenvolvimento

**20 de dezembro de 2026**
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

A próxima prioridade proposta é testar interrupções, pouca memória, falta de espaço e retomada no celular. O seletor de arquivos, o compartilhamento e a recuperação ainda precisam de validação em Android e iPhone físicos. O painel administrativo continua em pausa.

## Etapa 07 · Assistente de escrita

O assistente de escrita funciona no aparelho com regras locais. A pessoa pode escrever livremente ou escolher entre 60 atividades em nove áreas, incluindo Educação e Obras e manutenção, e um atalho com as mais usadas. Local e período são opcionais. Com duas atividades reconhecidas, é possível comparar a frase e os tópicos antes de escolher. A pessoa pode aceitar, editar ou manter o texto original. Uma nova experiência começa sem as escolhas anteriores.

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

## Situação das próximas entregas

| Etapa | Estado e próxima decisão | Como validar |
|---|---|---|
| 06 · Conta e backup | Projeto Supabase ativo em São Paulo. Cadastro, login e cópias manuais implementados. Confirmação, recuperação por código e login social implementados no editor. Faltam homologação e configuração externa dos provedores. | Usar duas contas de teste e dois aparelhos. Confirmar isolamento, exclusão e restauração. Validar conflitos e retomada offline em aparelhos físicos. |
| 07 · Assistente de escrita | Escrita guiada e revisão local disponíveis. Ampliação do vocabulário em andamento. IA externa fica para uma etapa futura, com controle de custo e consentimento por envio. | Testar profissões, datas e empresas ausentes. Rejeitar qualquer fato novo. Manter Aceitar e Editar. |
| 08 · Sites públicos | HTML, PDF, QR de endereço existente e servidor de teste disponíveis. Definir domínio e hospedagem. | Testar prévia, aprovação, publicação, remoção e expiração em ambiente separado. |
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
- A simulação dos fluxos de nuvem não substitui o teste com uma caixa de e-mail real. Nenhum site foi publicado.
