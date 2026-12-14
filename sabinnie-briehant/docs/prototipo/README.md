# Protótipo — Radar de Aderência de Prospects com IA

**Link do Claude Design:** https://claude.ai/artifact/GyxnaB1g5XB2qVSNWbwvnV

Protótipo navegável feito a partir do [`prd.md`](../prd.md) e do [`design.md`](../design.md). Todos os dados são fictícios.

## Arquivos

| Arquivo | O que é |
|---|---|
| `Main.dc.html` | Código-fonte da tela no Claude Design |
| `canvas.json` | Configuração do canvas no Claude Design |
| `prototipo.html` | HTML exportado do Claude Design (Share › Export): abre direto no navegador |

O `Main.dc.html` precisa do runtime do Claude Design. Para navegar, abra o `prototipo.html` no navegador ou use o link acima.

## Fluxo

1. **Prospecção** (H1): filtros por porte, macrorregião, UF e segmento. A busca já vem com o exemplo do PRD (grande porte, SP, Manufatura). Mostra só empresas ainda não avaliadas, com o estado "nenhuma empresa encontrada".
2. **Qualificação** (H2–H7): consulta de CNPJ simulada, com os estados consultando, ok, falha (preenchimento manual) e CNPJ inválido. Depois vêm os 3 critérios e o cálculo do score base pela regra do PRD. O resultado traz a aderência, o detalhamento por critério, a justificativa, a sugestão de abordagem e o botão "Salvar no ranking".
3. **Ranking** (H8–H10): ordenação pelo Score atual (potencial) ou, sem ajuste, pelo Score base (regra), com o desempate do PRD. Filtros por UF, segmento, porte, aderência e "dados incompletos a revisar". O painel de detalhes mostra os 3 scores, a mudança de faixa, a justificativa e o histórico com a data da próxima reanálise.

## CNPJs para testar a qualificação

| CNPJ | Situação simulada |
|---|---|
| 11.222.333/0001-81 | Consulta com sucesso (Manufatura, SP) |
| 21.222.324/0001-44 | Consulta à Receita falha: preenchimento manual e "dados incompletos a revisar" |
| 88.999.000/0001-98 | CNPJ inapto: eliminatório |
| 11.222.333/0001-80 | Dígito verificador inválido: eliminatório |

**IA indisponível:** no Claude Design, o botão Tweaks do artboard tem a opção `iaIndisponivel`. Ligada, ela mostra a justificativa gerada pela regra (H7).

## Valores provisórios usados

São as premissas do PRD que ainda estão em aberto:

- redução de 10 pontos por critério ausente;
- faixas de pedidos por mês: 1–50, 51–200, 201–1.000 e acima de 1.000;
- piso eliminatório de R$ 50 mil por ano.
