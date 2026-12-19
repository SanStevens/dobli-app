# Dobli · Perfil, rascunhos e modelos

18 de dezembro de 2026 · Versão de teste

A tela inicial mantém os dois cartões. Toque no ícone da pessoa, no canto superior direito, para abrir **Meu Perfil Dobli**, **Meus documentos** e os controles de privacidade.

## Como experimentar

1. Preencha seu nome e telefone no perfil. Confira os dados e confirme o salvamento.
2. Abra **Gerar meu Currículo**. Em **Escolher informações**, marque apenas o que deseja usar.
3. Escreva “trabalhei numa loja atendia cliente organizava produto e mexia no caixa”. Confira a sugestão e escolha aceitar, editar ou manter o texto original. Guardar o texto para reutilização é opcional.
4. Escolha um modelo, marque o coração e aguarde **Salvo neste aparelho**. Feche e reabra o aplicativo no mesmo ambiente.
5. Crie um portfólio com o mesmo perfil. Na prévia, toque em **Escolher o que mostrar** e desmarque o telefone. Confira o site e a versão PDF.
6. Altere o telefone no perfil. Selecione os documentos que devem receber a mudança ou toque em **Manter como estão**.

## Entregas dos itens 1 a 12

| Item | O que mudou | Como conferir |
|---|---|---|
| 1 · Arquitetura | O editor, o perfil, o catálogo, as regras de texto e o armazenamento têm módulos próprios. O navegador usa IndexedDB e o Expo usa SQLite. | Reabra um rascunho offline. Verifique a etapa e o modelo. |
| 2 · Meu Perfil Dobli | Nome, profissão, contatos, redes, experiência, formação, cursos, certificados, habilidades, idiomas, projetos, resumo, foto e galeria. | Preencha do zero ou revise os dados de um documento antes de salvar. |
| 3 · Espaços locais | Cada conta confirmada usa seu identificador. O visitante mantém os rascunhos anteriores sem vínculo. | Entre, saia e volte à conta. Copiar um documento do visitante e enviar uma cópia à nuvem exigem decisões separadas. |
| 4 · Preferências e privacidade | Redução de movimento, limpeza de recentes e seleção dos dados visíveis no portfólio. | O nome e a profissão identificam a página. Os campos opcionais desmarcados ficam fora do site e da impressão. |
| 5 · Arquivos | Guarda originais e certificados quando autorizado. Aceita PDF, TXT, JPG e PNG de até 16 MB por arquivo. | Confira o nome, baixe o original ou autorize uma nova leitura local. |
| 6 · Reutilização | Permite usar o perfil, escolher grupos de dados ou começar do zero. | Ao editar o perfil, apenas valores de texto iguais aos anteriores são candidatos à atualização. A pessoa escolhe os documentos e confirma. Fotos, cópias remotas e sites publicados não são atualizados. |
| 7 · Catálogo | Mantém 110 currículos e 26 portfólios. As configurações de impressão são abertas conforme o uso. | Troque o modelo sem rede. As miniaturas são geradas conforme aparecem na tela. |
| 8 · Versões | Cada documento guarda o modelo escolhido. A compilação verifica os arquivos protegidos da primeira edição. | O teste de Cadência compara uma edição antiga com uma nova simulada. |
| 9 · Descoberta | Busca sem acentos, filtros por categoria, favoritos e até 24 recentes. Há filtro de foto para currículos. | Procure por “cadencia”, marque como favorito e compare com outro modelo. |
| 10 · Revisão local | Regras de escrita, lembretes sobre contatos e períodos, revisão de dados em andamento e biblioteca opcional de textos aprovados. | Confira a sugestão antes de aplicar. O assistente usa regras locais com vocabulário limitado. |
| 11 · Armazenamento | Mostra estimativas por tipo, permite remover itens ou apagar o espaço local selecionado com confirmação. | Confira a conta exibida antes de excluir. A estimativa pode omitir mídias antigas e a estrutura do banco. |
| 12 · Testes e desempenho | Testes automatizados de retomada, conflitos entre abas, contas simuladas, filtros, versões e privacidade. A lista de resultados é paginada. | O catálogo sintético tem 3.026 opções para teste de funcionamento. A quantidade de modelos reais é 136. |

## Preservação e limites

- Para usar o HTML, baixe o arquivo e abra em uma janela normal. A disponibilidade de dados de arquivos locais depende do navegador, perfil, endereço e aparelho. Guarde a versão anterior até confirmar que os rascunhos apareceram. Limpar o navegador ou desinstalar o aplicativo pode apagá-los.
- O espaço de visitante é compartilhado por quem acessa a mesma instalação ou perfil de navegador. A separação entre contas é lógica. A versão seguinte acrescentou [proteção aos registros locais](Dobli-Editor.md). Ao sair da conta, os dados locais dela ficam guardados para o próximo acesso.
- A exclusão local preserva outras contas, cópias remotas e publicações. O histórico desta versão inicial usa as fotos atuais. A partir de 19 de dezembro, as novas versões incluem fotos. Duplique o documento para preservar as fotos antes de trocá-las.
- As configurações e os recursos visuais acompanham o aplicativo para uso offline. Cada nova edição exige uma compilação. A distribuição remota de modelos, a IA externa, a ativação dos provedores de login social e a hospedagem pública ficam para outras etapas.
- A geração de pacotes Android e iOS foi conferida. O teste em aparelhos físicos e a validação com contas reais permanecem pendentes.

## Manutenção e testes

Use Node 24. Após instalar as dependências com `npm ci`, configure `CHROMIUM` com o caminho do executável. Para testar a migração, defina `DOBLI_PREVIOUS` com o caminho para a versão HTML anterior. Os testes usam dados fictícios em perfis temporários.

```sh
npm run test:workspace
npm test
node test-motion.mjs
node test-lote.mjs
node build.mjs
npx expo export --platform all
```

Para acrescentar uma edição compatível, guarde um novo JSON em `src/editions` com o mesmo identificador e uma versão maior. Um modelo novo recebe o próximo identificador livre do seu tipo. O portfólio informa também o layout, o identificador de impressão e sua versão. Uma mudança incompatível exige preservar o motor antigo e registrar outro. O arquivo `locked.json` protege a primeira edição. Acrescente os arquivos aprovados à proteção ao lançar novas versões.
