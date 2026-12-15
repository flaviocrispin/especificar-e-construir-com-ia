# Plano técnico — Conferência de chaves Pix em lote

[Spec da funcionalidade](spec.md) · [Tarefas](tasks.md) · [Constituição](../../constituicao.md) · [Plano geral](../../plano-implementacao-geral.md)

## Arquitetura e arquivos

O lote usa módulos ES e APIs nativas. As duas interfaces usam o mesmo leitor, processamento e exportação.

| Módulo | Responsabilidade técnica |
| --- | --- |
| `src/lote/leitura.js` | `lerCsv(conteudo, { limite })` já devolve `{ separador, cabecalho, registros }` e rejeita erros estruturais antes da classificação. |
| `src/lote/processamento.js` | Receber cabeçalho e registros, classificar as linhas com o núcleo da validação avulsa e retornar resultados e resumo. Expor o progresso para a Web. |
| `src/lote/exportacao.js` e `src/lote/mascaramento.js` | Serializar CSV ou JSON a partir do lote processado e aplicar a opção de máscara na exportação. |
| `src/cli.js` | Ler o arquivo com Node.js, aplicar o limite de 100 mil linhas e tratar saída padrão, diagnósticos e gravação com `-o`. |
| `web/lote.js` e `web/lote-worker.js` | Aplicar o limite de 10 mil linhas, processar localmente com Worker, permitir cancelamento e gerar download com `Blob`. |

## Integração e verificação

1. Jéssica entregou a leitura e os testes em T07–T10.
2. Rebecca implementa classificação, duplicatas, resumo e exportação em T11–T15.
3. Rebecca integra a CLI em T16–T19. Jéssica integra a Web em T20–T23 sobre a tela da [validação avulsa](../002-validacao-avulsa/plan.md).
4. A dupla verifica o resultado do lote, mede o desempenho e documenta a entrega em T24–T26.

A leitura própria demanda testes de aspas, BOM, separadores e linhas físicas. O processamento em memória permite marcar a primeira duplicata e exige verificações nos limites de tamanho. O Worker mantém o processamento local e exige testar cancelamento e reinício. Rodar `node --test`, comparar o CSV das duas interfaces com e sem máscara e registrar a medição de 10 mil linhas em `docs/revisao.md`.
