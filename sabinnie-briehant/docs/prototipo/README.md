# Protótipo — Radar de Aderência de Prospects com IA

**Link do Claude Design:** https://claude.ai/artifact/GyxnaB1g5XB2qVSNWbwvnV

Protótipo navegável feito a partir do [`prd.md`](../prd.md) e do [`design.md`](../design.md). Todos os dados são fictícios, e a busca, as APIs e a IA são simuladas.

## Arquivos

| Arquivo | O que é |
|---|---|
| `Main.dc.html` | Código-fonte da tela no Claude Design (versão atual: 2 telas, score com dados públicos) |
| `AltA-score-parcial.dc.html`, `AltB-score-proporcional.dc.html` | Pranchetas com as duas alternativas da pergunta em aberto 4 (ver abaixo) |
| `canvas.json` | Configuração do canvas no Claude Design (pranchetas, título e nota de decisão) |
| `prototipo.html` | HTML exportado do Claude Design em 16/12/2026 (Share › Export). Abre direto no navegador e traz só a tela navegável; as pranchetas de alternativas ficam no link do Claude Design |

O `Main.dc.html` precisa do runtime do Claude Design. Para navegar, abra o `prototipo.html` no navegador ou use o link acima.

## Fluxo

1. **Tela 1: Filtros de busca** (H1): região (macrorregião, UF, município), segmento ou código CNAE, porte (ME, EPP, Demais) e uma frase opcional da solução, com contador até 200 caracteres. Mostra erros de campo obrigatório.
2. **Processamento** (H2): progresso em 5 etapas (busca, gatekeeper ATIVA, enriquecimento BrasilAPI → ReceitaWS, Score objetivo, IA).
3. **Tela 2: Ranking e dossiê** (H2–H9):
   - contadores de candidatas, descartadas (não ATIVA), no ranking, dados incompletos e IA pendente;
   - ranking com Score objetivo (Receita) /70, Score contextual (IA) /30, Score de aderência, faixa e status, com filtros por faixa e por "dados incompletos a revisar";
   - seção "sem score" para CNPJs que nenhuma das APIs conseguiu consultar;
   - dossiê com dados cadastrais, QSA, fonte da consulta, os 3 itens do score objetivo com barras, tópicos e alertas da IA, e sugestão de abordagem.

## O que a busca padrão mostra

Filtros: Sudeste / SP · Manufatura · EPP e Demais.

| Situação | Empresa fictícia |
|---|---|
| Exemplo do PRD (70 + 24 = 94, alta) | Plásticos Horizonte S.A. |
| Desempate por score objetivo (dois com 70) | Química Fina Paulista S.A. e Têxtil Ipiranga Ltda. |
| CNAE secundário vale metade | Eletrônicos Atibaia Ltda. |
| Capital social vazio: dados incompletos, dados vindos da ReceitaWS | Alimentos Serra Azul Ltda. |
| Análise da IA pendente | Química Fina Paulista S.A. |
| Descartadas (BAIXADA, INAPTA, SUSPENSA) | 3 empresas, só no contador |
| Sem score (as duas APIs falharam) | Cerâmica Bandeirante Ltda. |

Para outros estados:
- **Nenhuma empresa:** busque Norte, ou Hotelaria em SP.
- **Exemplo do PRD com score 24:** busque Nordeste / BA · Hotelaria · ME.
- **IA indisponível para todas as empresas:** use o botão Tweaks do artboard no Claude Design e ligue `iaIndisponivel`.

## Valores provisórios usados

São as premissas do PRD que ainda estão em aberto:

- tabela CNAE → segmento: alto 30, médio-alto 22, médio 15; CNAE secundário vale metade;
- porte: Demais 15, EPP 8, ME 3;
- capital social: ≥ R$ 10 mi = 10 · ≥ R$ 1 mi = 7 · ≥ R$ 100 mil = 4 · abaixo disso = 1;
- tempo de abertura: ≥ 10 anos = 15 · ≥ 5 = 10 · ≥ 2 = 5 · abaixo disso = 0;

## Alternativas e decisão (pergunta em aberto 4)

No canvas, abaixo do protótipo, há duas pranchetas lado a lado para a pergunta "sem a IA, como calcular a faixa?":

| Prancheta | Proposta | Efeito na Química Fina Paulista (objetivo 70, IA pendente) |
|---|---|---|
| `AltA-score-parcial.dc.html` | Faixa e posição sobre o score parcial (máximo 70) | 5º lugar, faixa média |
| `AltB-score-proporcional.dc.html` | Faixa e posição provisórias: objetivo ÷ 70 × 100 | 1º lugar, faixa alta (provisória) |

**Decisão (16/12/2026): alternativa A.** A nota verde no canvas e o PRD (premissa 13 e pergunta em aberto 4) registram o motivo. O protótipo navegável já segue a alternativa A.
