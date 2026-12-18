# Dobli

**Dobra, monta e mostra.** O Dobli ajuda a transformar experiências de trabalho em um currículo A4 ou em um portfólio que pode ser salvo como site ou PDF.

<p>
<img src="docs/inicio.png" width="185" alt="Escolha entre portfólio e currículo">
<img src="docs/sugestao.png" width="185" alt="Aprovação do texto">
<img src="docs/curriculo.png" width="185" alt="Prévia do currículo">
<img src="docs/portfolio.png" width="185" alt="Prévia do site">
</p>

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
5. Na tela inicial, escolha **Gerar meu Portfólio** e reutilize os dados enquanto o app estiver aberto. Adicione seus projetos e alterne entre a prévia do site e a versão para impressão.

## O que está implementado

- PDF com texto, TXT e imagem do currículo. O Tesseract lê imagens e páginas sem texto em português no aparelho. O reconhecimento pode errar nomes e datas. Confira os campos antes de exportar. O limite de importação é de 16 MB e 20 páginas.
- Uma foto de perfil e até 12 imagens de trabalho, inclusive páginas de PDF. A leitura do LinkedIn usa um PDF fornecido pela pessoa. O link informado aparece no documento.
- 74 adaptações do caderno de referências, mais Começo para primeiro emprego. A tabela em [src/models.json](src/models.json) registra página, categoria, posição da coluna, cabeçalho, estilo, cor e foto. Em cada grupo de quatro, a ordem é da esquerda para a direita, de cima para baixo. Começo é adicional e compartilha a base de Essencial.
- Um único gerador em [src/pdf.js](src/pdf.js) mede linhas, pagina colunas e incorpora fontes. A prévia usa PDF.js. A arquitetura é parametrizada e alguns modelos compartilham estruturas. As proporções são aproximações das imagens de referência. Falta validar a fidelidade individual e imprimir em aparelhos reais.
- Dezesseis temas em [src/site.js](src/site.js). O HTML é independente e os dados são escapados. O PDF de portfólio usa uma composição própria, sem animações. O compartilhamento no celular passa pelo menu do sistema.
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

Os dados do editor ficam na memória da sessão. Salve o resultado antes de fechar. O compartilhamento nativo cria um arquivo no cache do app. O site exportado inclui os dados visíveis, os projetos e as fotos escolhidas. Confira tudo antes de compartilhar.

Para enviar um site que já está na internet, use **Compartilhar meu site** e informe o endereço HTTPS para criar o QR code localmente. O Dobli não verifica a propriedade ou a disponibilidade desse endereço.

Por padrão a publicação está desligada. O servidor experimental em `server.mjs` escuta em 127.0.0.1 na porta 8787. Para teste local, execute `node server.mjs` e gere o editor com `EXPO_PUBLIC_DOBLI_URL=http://127.0.0.1:8787 node build.mjs`. Abra o HTML no mesmo computador. A publicação exige um toque explícito, entrega link e QR code e expira em 30 dias. Mantenha o endereço privado de remoção separado do endereço público.

Antes de abrir o serviço à internet, use origem exclusiva com HTTPS, autenticação de publicadores, limites por usuário, controle de abuso, política de privacidade e armazenamento persistente. O servidor de teste recebe HTML e não tem contas ou cotas. Nenhum domínio foi configurado por padrão.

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

Em **Gerar meu Portfólio**, preencha os dados e abra **Ver modelos**. O seletor mostra os 26 visuais pelo nome. A troca preserva as miniaturas e a posição de leitura. A prévia do site permite testar o menu. O PDF é uma versão estática em A4, sem os controles do site.

Veja a [comparação individual](docs/lote-1.md) antes de aprovar o lote. Percurso e Órbita são interpretações parciais por falta de capturas do conteúdo carregado. As referências originais permanecem fora do repositório. Nenhum outro lote foi iniciado.

Para repetir a verificação, execute `node test-lote.mjs` após instalar o Chromium conforme a seção de validação. O teste gera exemplos fictícios em `build/lote` e verifica larguras, âncoras, menu móvel, janela de imagem e abertura de currículo. O movimento é reduzido durante as capturas para permitir a comparação dos estados finais.

## Interações dos portfólios

![Galeria de demonstração do Dobli](docs/galeria.jpg)

Os 26 modelos de site permitem ampliar o retrato e abrir uma galeria sobre o portfólio. Toque nas setas, deslize horizontalmente ou use as teclas de direção. Para voltar ao conteúdo, use Fechar ou Esc. As transições respeitam a preferência de movimento reduzido. O PDF permanece estático.

Execute `node test-motion.mjs` para verificar os 26 modelos com dados fictícios, retratos, projetos, teclado e movimento reduzido em Chromium. As larguras verificadas são 320, 390, 768 e 1440 pixels. O arquivo de exemplos gerado em build/showroom.json é local.
