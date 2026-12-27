# Publicação de currículos e portfólios

**Piloto do Ciclo 12.2 · versão 5.12.1 · 27 de dezembro de 2026**

O [editor web do Dobli](https://dobli.kavri.site/) está no ar. A publicação está liberada para uma conta de teste confirmada. O aplicativo continua funcionando sem conta para edição, exportação e prévia privada. O painel administrativo não está no pacote publicado.

## Como testar

1. Antes de sair do HTML antigo, abra **Meus documentos** e escolha **Baixar cópia** em cada rascunho importante. Guarde o arquivo .dobli e a senha. A cópia inclui textos e imagens do documento, inclusive dados ocultos. Mantenha os originais e as versões anteriores separados.
2. Abra o editor web e entre na conta do piloto antes de iniciar um documento. Use **Meus documentos → Abrir uma cópia** para trazer um rascunho. O arquivo local e o site têm armazenamentos diferentes.
3. Em **Pronto para mostrar**, toque em **Ver link**. No portfólio, também é possível usar **Compartilhar meu site → Consultar publicação**. Um link externo já informado tem seu próprio gerenciamento.
4. Escolha o endereço e a validade de 7, 30 ou 90 dias, ou sem prazo. Use de 3 a 48 letras minúsculas sem acentos, números e hífens. A confirmação verifica a disponibilidade.
5. Selecione os campos. Nome e profissão aparecem na prévia. E-mail, telefone, cidade, LinkedIn, demais redes e fotos começam desmarcados. Revise também o conteúdo de textos livres e imagens.
6. Escolha o acesso por link ou com senha. A senha do link deve ter pelo menos 12 caracteres e até 72 bytes. Evite a senha da conta. Envie a senha separadamente. Cinco erros no mesmo link em uma janela de dez minutos bloqueiam a abertura pelo restante da janela.
7. Confira a versão final. Para o currículo, use **Ampliar leitura**. Só **Publicar agora → Confirmar publicação** envia o arquivo. O link e o QR code funcionam para a última versão confirmada. Quem abrir a publicação poderá salvar cópias.
8. Em **Minhas publicações**, consulte a validade e retire do ar quando quiser. Também é possível voltar pelo próprio documento para atualizar com o mesmo endereço, escolher os campos de novo e manter, trocar ou remover a senha. A validade recomeça após a atualização confirmada. Alterar ou apagar o rascunho local não altera o arquivo no ar. Cópias baixadas antes da retirada ficam com quem as salvou.

Fora do piloto, a proposta privada guarda o endereço, prazo e preferência de proteção no rascunho. Nenhuma senha é solicitada para a proposta. O QR de uma página externa continua disponível ao informar um link HTTPS compatível. O Dobli não verifica a propriedade de sites externos.

## Infraestrutura

| Domínio | Destino | Função |
|---|---|---|
| dobli.kavri.site | dobli-editor | Editor web com publicação condicionada à conta |
| cv.kavri.site | dobli-publicacoes | PDF A4 por endereço exato |
| perfil.kavri.site | dobli-publicacoes | HTML interativo com política restritiva de scripts |

O site institucional e o www continuam em kavri-site. O leitor usa a chave publicável do projeto. Não há chaves administrativas no cliente. As funções do banco impedem acesso direto às tabelas pelo visitante. A função de leitura verifica bloqueio, senha, validade e conta mesmo quando chamada fora do leitor. O servidor guarda um hash de senha com bcrypt. O app não inclui a senha no link, no QR ou no rascunho.

A lista de participantes está em dobli_private.publication_pilots e é independente da permissão editorial do catálogo. A migração foi aplicada no Supabase sob o nome dobli_publications_pilot. O arquivo SQL local substitui o rascunho não instalado da 5.12.0. Não executar novamente em um projeto já migrado.

Limites escolhidos para o piloto por conta:

- Oito arquivos com conteúdo, contando os vencidos até a retirada. Até 24 endereços reservados.
- PDF de até 6 milhões de bytes antes de Base64. HTML de até 8 milhões de bytes.
- O prazo encerra o acesso. O conteúdo vencido permanece armazenado até ser retirado, substituído ou até a conta ser apagada. O endereço fica reservado após a retirada para evitar que o QR antigo passe a apontar para outra pessoa. Na exclusão de conta, o banco elimina o vínculo, a chave do documento, o arquivo e o hash, preservando o endereço bloqueado.

## Reproduzir e verificar

Em Linux, instale as dependências com npm ci e defina CHROMIUM com o caminho do navegador. Execute npm run test:publication. O pacote padrão permanece local. O comando DOBLI_PUBLICATION_STAGE=enabled node build.mjs produz o editor conectado em build/online/index.html. Não use a variável do servidor experimental ao mesmo tempo.

O comando node publication/build.mjs prepara o leitor e o manifesto de quatro partes para entrega do HTML em ordem. Para cada parte, use o tamanho indicado no manifesto e os bytes consecutivos do HTML. O editor utiliza uma vinculação ASSETS com execução do Worker antes dos arquivos. O leitor recebe DOBLI_PUBLIC_KEY. Os testes comparam a resposta do editor byte por byte e verificam a exclusão do painel. A compilação e os testes não publicam nada.

A validação real abriu a apresentação do editor, um PDF fictício e a tela de senha do portfólio. Os exemplos foram inseridos diretamente no banco com validade curta. A função de leitura rejeitou a senha incorreta e liberou a correta. As duas amostras foram excluídas e as URLs deixaram de abrir no navegador. O envio pelo editor autenticado foi simulado com interceptação de rede. Os testes de toque usaram Chromium em dimensões móveis.

## Antes de ampliar o piloto

- Validar o envio pela conta real, a leitura do QR por outro aparelho, a atualização e a remoção em Android e iOS físicos, inclusive em rede instável.
- Verificar identificadores de links em registros, cotas e custos reais, retenção dos endereços, limpeza de vencidos, moderação de conteúdo e limites de tráfego. Revisar os modelos de site e os scripts permitidos ao atualizar o leitor.
- Para suspender um participante, remova a autorização específica do piloto. A leitura e novas publicações dependem dela. A conta mantém a opção de retirar o conteúdo. Restaurar a autorização pode reativar arquivos válidos ainda não retirados. Evite alterar a agência, as cópias privadas e o catálogo ao suspender publicações.
