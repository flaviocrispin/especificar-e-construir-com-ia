# Protótipo — Radar de Aderência de Prospects com IA

**Link do Claude Design:** https://claude.ai/artifact/GyxnaB1g5XB2qVSNWbwvnV

Protótipo navegável feito a partir do [`prd.md`](../prd.md) e do [`design.md`](../design.md). Todos os dados são fictícios, e a busca, as APIs e a IA são simuladas.

## Arquivos

| Arquivo | O que é |
|---|---|
| `Main.dc.html` | Código-fonte da tela no Claude Design (2 telas; busca e score iguais aos do código, com a lista de 30 empresas) |
| `Redesenho.dc.html` | Redesenho da tela de ranking para o teste de usabilidade: filtros na lateral com contagem por opção, comparação lado a lado, dossiê e cenários de simulação (IA indisponível, APIs instáveis, rede lenta, busca sem resultados). Usa o mesmo bloco de lógica e a mesma lista do `Main.dc.html` |
| `AltA-score-parcial.dc.html`, `AltB-score-proporcional.dc.html` | Pranchetas com as duas alternativas da pergunta em aberto 4 (ver abaixo) |
| `canvas.json` | Configuração do canvas no Claude Design (pranchetas, título e nota de decisão) |
| `prototipo.html` | HTML exportado do Claude Design em 16/12/2026 (Share › Export), com a correção da busca aplicada. Abre direto no navegador e traz só a tela navegável; as pranchetas de alternativas ficam no link do Claude Design |

O `Main.dc.html` precisa do runtime do Claude Design. Para navegar, abra o `prototipo.html` no navegador ou use o link acima.

## Fluxo

1. **Tela 1: Filtros de busca** (H1): região (macrorregião, as 27 UFs, município), segmento ou código CNAE, porte (ME, EPP, Demais) e uma frase opcional da solução, com contador até 200 caracteres. Todos os filtros são opcionais: em branco, vale "todas".
2. **Processamento** (H2): progresso em 5 etapas (busca, gatekeeper ATIVA, enriquecimento BrasilAPI → ReceitaWS, Score objetivo, IA).
3. **Tela 2: Ranking e dossiê** (H2–H9):
   - contadores de candidatas, descartadas (não ATIVA), no ranking, dados incompletos (fora do ranking) e IA pendente;
   - **avisos da busca**: se nenhuma empresa atende a todos os filtros, a busca relaxa os filtros em ordem (município, porte, UF → macrorregião, macrorregião, CNAE → segmento, segmento), mostra um aviso por passo, marca o resultado como **aproximado** e diz quais filtros foram usados. Os dados e o score das empresas nunca mudam;
   - ranking com Score objetivo (Receita) /70, Score contextual (IA) /30, Score de aderência, faixa e status, com filtro por faixa;
   - seção "dados incompletos a revisar · sem score", com o motivo de cada empresa;
   - dossiê com dados cadastrais, QSA, fonte da consulta, os 3 itens do score objetivo com barras, e tópicos e alertas da IA.

## Mesmos dados e mesma regra do código

A busca e o score do protótipo ficam entre os marcadores `/* LOGICA-INICIO */` e `/* LOGICA-FIM */` do `Main.dc.html`. Eles repetem `radar/regras.py`, `radar/score.py` e `radar/busca.py`. A lista é a mesma de `radar/dados_prospects.py`: 30 empresas fictícias, com os mesmos CNPJs, dados e análises da IA. Dois testes garantem isso:

- `tests/prototipo/busca.test.mjs` (Node.js, `node --test tests/prototipo`): ranking, relaxamento com avisos, comparação tolerante, desempate e uma varredura de mais de 4 mil combinações da tela, nenhuma vazia;
- `tests/test_prototipo.py` (pytest): a base do protótipo é a lista do código, e a busca em JavaScript dá o mesmo resultado da busca em Python (ranking, scores, faixas, avisos) em mais de 11 mil combinações de filtros. Sem Node.js, o segundo teste é pulado.

## Redesenho para o teste de usabilidade

O `Redesenho.dc.html` (prancheta "Ranking com filtros" no Claude Design) tem visual e cenários próprios, mas copia o bloco `LOGICA-INICIO`…`LOGICA-FIM` do `Main.dc.html` sem mudanças:

- região, UF, município, segmento ou CNAE e porte passam pela mesma busca do código. Se nada atende exatamente, a tela mostra o aviso "a busca ajustou os filtros", com os avisos da busca e os filtros usados;
- faixa, score mínimo e situação da IA só filtram o que a busca devolveu;
- o número ao lado de cada opção conta as empresas que atendem exatamente, sem ampliar;
- as empresas com cadastro incompleto ficam fora do ranking, numa seção com o motivo;
- a ordem segue a regra R7 (aderência, objetivo, capital, menor CNPJ). Enquanto a IA responde, a lista fica parada até a pessoa clicar em "Reordenar agora".

`tests/prototipo/redesenho.test.mjs` roda o componente inteiro em Node.js. Ele confere que o bloco de lógica é igual ao do `Main.dc.html`, que o ranking sem filtros tem a ordem e os totais do código, e que 10.800 combinações de filtros da tela dão o mesmo resultado e os mesmos avisos da busca do código, nenhuma vazia. Também cobre os cenários de IA indisponível, o dossiê de todas as empresas e o porte.

A lista do código não tem a "sugestão de abordagem" da IA, então o dossiê do redesenho só mostra justificativa e alertas.

## O que a busca padrão mostra

Filtros: Sudeste / SP · Manufatura · EPP e Demais.

| Situação | Empresa fictícia |
|---|---|
| Exemplo do PRD (70 + 24 = 94, alta) | Plásticos Horizonte |
| Desempate por capital social (dois com 70 e objetivo 70) | Química Fina e Têxtil Ipiranga |
| Análise da IA pendente (vale só o objetivo) | Química Fina e Têxtil Ipiranga |
| CNAE secundário vale metade | Eletrônicos Atibaia |
| Descartada (BAIXADA), só no contador | Cerâmica Bandeirante |

Para outros estados:
- **Resultado aproximado com avisos:** UF SP, município Campinas e segmento Hotelaria. A busca remove o município, troca SP pelo Sudeste e depois remove a região, e termina em Hotel Serra Gaúcha e Pousada Recanto.
- **UF incoerente com a macrorregião:** Sul com UF DF. Vale a UF, com aviso.
- **Dados incompletos (fora do ranking):** limpe os filtros. Aparecem Alimentos Serra Azul, Móveis Paraná e Gráfica Aurora, cada uma com o motivo.
- **Dados vindos da ReceitaWS:** abra o dossiê da Logística Planalto.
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
