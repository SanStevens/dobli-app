# Teste da versão 5.13.6

A branch `teste/5.13.6` parte da versão 5.13.5. O site principal e a prévia têm publicações independentes. Fazer push não publica nenhum dos dois.

## Teste manual

1. Abra a prévia com dados fictícios. O endereço é público. Os dados locais do site principal não aparecem aqui.
2. Em **Meu Dobli**, toque em **Procurar emprego**. Sem um currículo pronto, siga a criação e confirme o documento. O teste usa o modo visitante.
3. Ative **Busca avançada**, selecione um cargo e toque em **Ampliar região de busca**. Teste cidades ou raio, depois o período de 15 dias e os filtros de contratação. **Ver oportunidades** monta os links no aparelho.
4. Se quiser consultar as fontes, abra **Buscar no Dobli**. Confira os filtros e toque em **Procurar vagas**. Confira também **Voltar**. A busca não envia candidaturas.
5. O teste não usa a conta do Dobli, o painel, a sincronização ou a publicação de perfis. O índice automático de posts está desativado. Os links externos abrem os sites escolhidos.

## Verificação local

Com as dependências instaladas e o Chromium disponível, execute em um terminal separado.

```sh
export DOBLI_PREVIEW_HOST=dobli-teste-5136.contato-stevens.workers.dev
node build.mjs
node publication/build.mjs
node test-preview.mjs
```

O resultado fica em `build/preview`. A compilação normal continua sem essa variável. O teste rejeita requisições do site principal, verifica o limite e simula uma busca com um currículo fictício. O HTML usa a política de conexão da própria origem. Antes de qualquer publicação da prévia, confira o nome do serviço de teste, a origem do pacote e o vínculo dos arquivos em `ASSETS`. A configuração usa `run_worker_first` para impedir a entrega direta das partes do HTML e `PREVIEW_LIMIT` para até 12 consultas por minuto por IP no ponto de atendimento. Sem esse vínculo, o editor recusa as consultas. Não há migração de dados nem agendamento.
