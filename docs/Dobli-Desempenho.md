# Dobli · Desempenho das prévias

20 de dezembro de 2026 · Ciclo 05

## Resultados locais

Comparamos a versão do ciclo 04 com a versão de teste do ciclo 05 em Chromium, sem rede, na janela de 390 × 844 pixels e com redução de movimento. Os rascunhos eram fictícios. A tabela mostra a mediana de três rodadas de cada versão.

| Medida | Ciclo 04 | Ciclo 05 | Redução |
|---|---:|---:|---:|
| Abertura até o primeiro passo das boas-vindas | 318 ms | 248 ms | 22% |
| Troca de modelo com 12 fotos | 128 ms | 109 ms | 15% |
| Memória JavaScript usada no início | 11.295 KiB | 4.703 KiB | 58% |
| Memória JavaScript após percorrer os portfólios | 14.589 KiB | 10.155 KiB | 30% |
| Caracteres de HTML nas quatro miniaturas | 2.365.019 | 616.407 | 74% |
| Pixels de páginas desenhados ao abrir o currículo | 6.423.220 | 2.569.288 | 60% |

Cada rodada mediu cinco aberturas e uma sequência de 26 trocas. A abertura conta o tempo entre iniciar a navegação e montar a tela. A troca começa na mudança do seletor e termina no evento de carregamento da prévia. O tempo para decodificar todas as fotos ou concluir as animações pode ser maior.

| Rodada | Abertura anterior | Abertura nova | Troca anterior | Troca nova |
|---|---:|---:|---:|---:|
| 1 | 318 ms | 220 ms | 147 ms | 130 ms |
| 2 | 526 ms | 248 ms | 128 ms | 109 ms |
| 3 | 297 ms | 365 ms | 128 ms | 108 ms |

Os tempos variaram entre rodadas. Após um último ajuste para liberar a referência da faixa de miniaturas ao sair da tela, uma verificação adicional do HTML entregue registrou 250 ms na abertura e 132 ms na troca. Essa verificação ficou fora das três rodadas comparativas. A medição de memória considera apenas o espaço ocupado no heap JavaScript após a coleta de lixo. Imagens decodificadas, memória gráfica e a memória total do processo exigem medições próprias. Os resultados não garantem os mesmos tempos no celular.

## O que mudou

- O HTML continua independente da internet e ocupa cerca de 12,8 MB. A geração de PDF, o leitor de PDF e o reconhecimento de texto são inicializados quando a pessoa usa cada recurso.
- A busca reutiliza os termos normalizados de cada edição. Filtros e categorias usam os dados resumidos do catálogo. A lista de favoritos preserva a ordem escolhida.
- A faixa de portfólios reduz as imagens para miniaturas em memória. A prévia principal e o site salvo usam as imagens do documento. No navegador, uma prévia grande usa um endereço temporário local, liberado ao trocar de modelo ou de tela. A versão nativa mantém o mecanismo de navegação já permitido no aplicativo.
- A prévia de um documento longo mantém a posição de todas as páginas e desenha as próximas à área visível. As páginas distantes liberam suas imagens. O arquivo exportado mantém todas as páginas. A ampliação usa o mesmo mecanismo.
- O editor reaproveita o PDF selecionado para a miniatura atual e limita a 18 as miniaturas de currículo guardadas em memória. Pedidos antigos deixam de preencher a faixa após uma troca.

## Como repetir

Use Node 24 e configure a variável de ambiente `CHROMIUM` com o executável local.

1. Execute `npm run test:performance` para gerar a versão de teste e medir o aplicativo. Para comparar um HTML anterior, execute `node test-performance.mjs caminho-do-html`. As duas versões usam o mesmo documento com quatro projetos e 12 fotos de 1.400 × 1.000 pixels e um currículo de cinco páginas.
2. O teste compara o conteúdo da prévia com o site baixado, verifica a ampliação, percorre o currículo até o fim e volta ao começo. Na versão atual, confere a liberação das páginas distantes, muda a largura para 320, 820 e 390 pixels e troca de modelo em sequência.
3. Use `node test-catalog.mjs` para testar busca, favoritos e versões em um catálogo sintético de 3.026 itens. Esse catálogo serve para testes. A instalação padrão continua com 110 currículos e 26 portfólios.
4. Para conferir o comportamento em aparelhos físicos, repita o fluxo com a galeria cheia, a redução de movimento ligada e desligada, troca de aplicativo, falta de espaço e retomada sem rede. Meça também a primeira abertura de PDF e a primeira leitura por câmera.
