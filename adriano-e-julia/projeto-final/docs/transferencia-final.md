# BidShield — transferência para revisão independente

## Estado

Este documento registra a contribuição frontend da Julia e deve ser revisado pelo Adriano e pelo agente dele. Não declara a revisão cruzada como concluída.

## Regras R1–R3 e demonstração

| Regra | Cenário oficial | Resultado esperado | Resultado observado | Evidência | Ambiente | Status |
|---|---|---|---|---|---|---|
| R1 | Pelo menos 5 participações; pelo menos 80% entre 5% e 20% acima do vencedor; fornecedor nunca vence | Alerta R1 de cobertura | Stub exibe alerta fixo com evidência numérica; cenário real não foi reprocessado nesta etapa | `docs/prd.md`, `motor/config.py`, `tests/motor/test_r1_cobertura.py`, painel Compliance | Stub | Parcial: real pendente |
| R2 | Pelo menos 6 cotações consecutivas, grupo de pelo menos 3 fornecedores, todos vencem no trecho | Alerta R2 de rodízio | Stub exibe alerta fixo com grupo e sequência; validação real pendente | `docs/prd.md`, `motor/config.py`, `tests/motor/test_r2_rodizio.py`, painel Compliance | Stub | Parcial: real pendente |
| R3 | Pelo menos 3 propostas e CV estritamente menor que 1% | Alerta R3 de preços próximos | Stub exibe alerta fixo com CV; validação real pendente | `docs/prd.md`, `motor/config.py`, `tests/motor/test_r3_precos_proximos.py`, painel Compliance | Stub | Parcial: real pendente |

O stub não cria alertas novos ao encerrar uma cotação. Portanto, ele demonstra leitura, filtragem e triagem dos alertas existentes, mas não comprova a execução real do motor.

## Fluxo recomendado para a apresentação

1. Login demonstrativo e identificação visual do perfil.
2. Comprador: consultar cotações, abrir uma cotação, criar uma cotação e conferir sigilo.
3. Fornecedor: abrir convite, enviar proposta, editar antes do prazo e visualizar o resultado pela Versão A.
4. Compliance: filtrar R1/R2/R3, abrir evidências, mudar status, informar justificativa e consultar histórico.
5. Mostrar testes locais e explicar a diferença entre stub e ambiente real.

## Dependências do backend

- Custo e comportamento do polling de 30 segundos no ambiente real.
- Leitura individual de convites encerrados.
- Validação real de RLS/permissões, encerramento, vencedor fixado, desempate e motor R1–R3.
- Restauração do cenário X1 e execução das capturas X2.

## Histórico recente

Os commits frontend recentes estão no branch local e são de Julia Neves. Nesta etapa foram criados `c0f95c2` (protótipo A/B), `9d14e7b` (documentação de entrega), `a345731` (hashes da transferência) e `0b669ef` (modo de comparação reproduzível); o último commit funcional anterior é `6f7df52` (e-mail demonstrativo). Após o fetch autorizado, a referência local informa 24 commits à frente e 0 atrás de `origin/aluno/adriano-e-julia`.
