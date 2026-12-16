# Especificação: Bid Shield

Esta especificação diz o que o sistema faz e por quê, sem decidir como. Os princípios do projeto estão em [`docs/constituicao.md`](constituicao.md). O PRD ([`docs/prd.md`](prd.md)) detalha as 17 histórias com todos os casos de borda; se os dois divergirem, vale o PRD, e esta spec é corrigida. A arquitetura fica no [`docs/design.md`](design.md).

## O quê

Um sistema de cotações entre empresas, com propostas lacradas e detecção de possível conluio entre fornecedores. Ele tem três perfis:
- o **comprador** cria a cotação e convida fornecedores;
- o **fornecedor** envia uma proposta que ninguém vê até o prazo;
- o **compliance** recebe alertas explicáveis quando o histórico da categoria mostra um padrão suspeito.

**Funcionalidade principal:** o encerramento da cotação com os alertas. Quando o prazo passa, a cotação encerra sozinha, o vencedor é definido por uma regra fixa e o histórico da categoria é analisado em busca de três padrões. O cadastro, as propostas e a triagem existem para alimentar e usar esse momento.

## Por quê

Num acordo entre fornecedores, cada cotação isolada parece legítima: o padrão só aparece no histórico. Hoje essa análise, quando existe, é manual e feita depois do fato. O Bid Shield faz a cotação dentro do sistema e, a cada encerramento, compara o histórico da categoria com três padrões descritos pelos guias do Cade e da OCDE:
- **R1, proposta de cobertura:** um fornecedor participa sempre, nunca vence e fica sempre um pouco acima do vencedor;
- **R2, rodízio de vencedores:** o mesmo grupo de fornecedores se reveza na vitória;
- **R3, preços próximos demais:** as propostas de uma cotação são quase iguais.

O sistema não acusa ninguém: gera um indício com os números que o justificam, e quem decide é uma pessoa do compliance.

**Limites das regras** (valem só cotações encerradas com vencedor; "participar" é ter enviado proposta):

| Regra | Gera alerta quando |
|---|---|
| R1 | o fornecedor participou de pelo menos 5 cotações da categoria, nunca venceu, e em pelo menos 80% delas ficou entre 5% e 20% acima do vencedor (5% e 20% contam) |
| R2 | pelo menos 6 cotações seguidas da categoria têm o mesmo grupo de pelo menos 3 fornecedores, todos venceram ao menos uma vez no trecho, e nenhum venceu duas seguidas |
| R3 | a cotação tem pelo menos 3 propostas e o coeficiente de variação dos totais (o desvio dos totais em relação à média, em proporção a ela) é menor que 1%; exatamente 1% não gera |

**Métrica de sucesso:** com o cenário de demonstração, cada regra gera exatamente o alerta esperado, e mudar um único preço faz o alerta correspondente desaparecer.

## Jornadas

1. **Comprador**
   1. Cria uma cotação com título, categoria, ao menos um item com quantidade, prazo futuro e ao menos dois fornecedores convidados.
   2. Até o prazo, vê só quantas propostas chegaram.
   3. Depois do prazo, vê todas as propostas em ordem e o vencedor, e avalia o vencedor de 1 a 5.
2. **Fornecedor**
   1. Faz o próprio cadastro com CNPJ válido.
   2. Vê os convites e envia o preço unitário de todos os itens mais o frete. O total é calculado pelo sistema, nunca informado pelo fornecedor.
   3. Pode alterar a proposta até o prazo.
   4. Depois do prazo, vê só se venceu ou não, nunca os valores ou os nomes dos concorrentes.
3. **Encerramento**
   1. A cotação encerra sozinha no prazo, sem ninguém precisar apertar um botão.
   2. Vence o menor total. No empate, vence quem tem a maior avaliação na categoria, depois quem alterou a proposta há mais tempo; se ainda empatar, vale uma ordem fixa entre os fornecedores.
   3. O histórico da categoria é analisado, e cada padrão encontrado vira um alerta para o compliance, sem duplicar alertas e sem desfazer uma triagem já feita.
4. **Compliance**
   1. Abre a fila de alertas, filtra por status e por regra, e vê as evidências e as cotações envolvidas.
   2. Muda o status para Em análise, Descartado ou Procedente. Nos dois últimos, a justificativa é obrigatória.
   3. Cada decisão fica no histórico do alerta, com quem decidiu e quando.
5. **Demonstração:** na tela de entrada, um botão abre os perfis fictícios (comprador, compliance e um fornecedor). Quem entra por ali tem exatamente as permissões de um usuário comum daquele perfil, e nenhuma senha aparece na tela.

## Critérios de aceite centrais

Os valores esperados foram calculados à mão. O PRD traz os demais casos de cada história, inclusive os de borda.

### Sigilo e propostas

```
Dado uma cotação aberta que já recebeu 3 propostas
Quando o comprador abre a cotação
Então vê "3 propostas recebidas", sem valores e sem os nomes de quem enviou
```

```
Dado uma cotação com 10 unidades do item A e 3 do item B
Quando o fornecedor envia R$ 12,35 para A, R$ 0,10 para B e R$ 5,00 de frete
Então o total registrado é R$ 128,80 (10 × 12,35 + 3 × 0,10 + 5,00)
```

```
Dado uma cotação cujo prazo já passou
Quando um fornecedor convidado tenta enviar ou alterar a proposta, por qualquer meio
Então nada é registrado, e uma proposta anterior, se houver, continua valendo
```

```
Dado uma cotação encerrada em que a proposta do fornecedor não venceu
Quando ele abre o resultado
Então vê só "não venceu", sem a posição, os valores ou os nomes dos concorrentes
```

### Encerramento e vencedor

```
Dado uma cotação com propostas de R$ 320,00 e R$ 355,00
Quando o prazo passa
Então o comprador vê a cotação encerrada, com o fornecedor de R$ 320,00 como vencedor e o outro 10,94% acima
```

```
Dado duas propostas com o mesmo total, de fornecedores com avaliação média 4 e 5 na categoria
Quando a cotação encerra
Então vence o fornecedor com avaliação 5
```

```
Dado uma cotação que já tem vencedor
Quando as avaliações da categoria mudam e o histórico é analisado de novo
Então o vencedor não muda
```

### Alertas (casos com e sem alerta para cada regra)

```
R3, preços próximos demais
Dado três propostas de R$ 1.000, R$ 1.002 e R$ 1.004 numa cotação encerrada
Quando o histórico da categoria é analisado
Então o compliance recebe um alerta de preços próximos demais, com o coeficiente de variação de 0,16%
```

```
R3, sem alerta
Dado uma cotação encerrada com só 2 propostas, ou com coeficiente de variação de exatamente 1%
Quando o histórico da categoria é analisado
Então nenhum alerta de preços próximos é gerado
```

```
R1, proposta de cobertura
Dado um fornecedor que participou de 5 cotações da categoria, nunca venceu e ficou 10% acima do vencedor em todas
Quando o histórico da categoria é analisado
Então o compliance recebe um alerta de proposta de cobertura, com as 5 cotações e a diferença média de 10%
```

```
R1, sem alerta
Dado o mesmo fornecedor com só 4 participações, ou com uma vitória entre elas
Quando o histórico da categoria é analisado
Então nenhum alerta de cobertura é gerado para ele
```

```
R2, rodízio de vencedores
Dado 6 cotações seguidas da categoria com os mesmos fornecedores A, B e C, e vencedores A, B, C, A, B, C
Quando o histórico da categoria é analisado
Então o compliance recebe um alerta de rodízio, com o grupo e as 6 cotações
```

```
R2, sem alerta
Dado as mesmas 6 cotações com um vencedor repetido em seguida no meio (A, B, B, C, A, B), ou um grupo de só 2 fornecedores
Quando o histórico da categoria é analisado
Então nenhum alerta de rodízio é gerado
```

### Triagem

```
Dado um alerta de cobertura já marcado como "Em análise"
Quando o mesmo fornecedor perde mais uma cotação da categoria nas mesmas condições
Então a fila continua com um alerta só, atualizado com a cotação nova, e o status "Em análise" é mantido
```

```
Dado um alerta novo
Quando o compliance tenta marcá-lo como "Descartado" sem justificativa
Então a mudança é recusada com "Obrigatória para Descartado e Procedente"
```

```
Dado um usuário comprador ou fornecedor
Quando ele tenta abrir a fila ou um alerta
Então não vê nenhum dado do alerta e volta para a própria área
```

## Alternativa considerada

O protótipo ([`docs/prototipo/index.html`](prototipo/index.html)) comparou duas formas de mostrar o resultado ao fornecedor:
- **Versão A:** só "venceu" ou "não venceu".
- **Versão B:** a posição no ranking, por exemplo "2º de 4".

Ficou a Versão A, porque a posição revelaria quantas empresas participaram e onde cada uma ficou, e isso ajuda um acordo entre fornecedores a conferir se foi cumprido.

## Fora do escopo

- R4 (supressão de propostas) e qualquer regra além de R1 a R3.
- Machine learning, score de risco e limites configuráveis.
- Ação automática contra fornecedor.
- Várias empresas compradoras no mesmo sistema, e cadastro público de comprador ou compliance.
- Importação de histórico e integração com o Mercado Eletrônico ou com a Sefaz.
- E-mail e notificações.
- Leilão e lances.
- Compra dividida por item.
- Prazo de entrega e múltiplas moedas.
- Pedido, nota fiscal e pagamento.
- Dashboards, gráficos e relatórios exportáveis.
- Aplicativo móvel.
