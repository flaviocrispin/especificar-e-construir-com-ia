# Especificação: Bid Shield

Resumo de entrega do laboratório (Aula 10). A fonte detalhada é o [`docs/prd.md`](prd.md), com todos os critérios de aceite no formato Dado/Quando/Então; em caso de divergência, o PRD vence. As regras do projeto estão em [`docs/constituicao.md`](constituicao.md), e a arquitetura em [`docs/design.md`](design.md).

## O quê

Uma aplicação web de cotações B2B com propostas lacradas e detecção de possível conluio entre fornecedores. Ela tem três perfis:
- o **comprador** cria a cotação e convida fornecedores;
- o **fornecedor** envia uma proposta que ninguém vê até o prazo;
- o **compliance** recebe alertas explicáveis quando o histórico da categoria mostra um padrão suspeito.

Publicada em https://bid-shield-cotacoes.vercel.app, só com dados fictícios.

## Por quê

Num acordo entre fornecedores, cada cotação isolada parece legítima: o padrão só aparece no histórico. Hoje essa análise, quando existe, é manual e feita depois do fato. O Bid Shield faz a cotação dentro do sistema e, a cada encerramento, compara o histórico da categoria com três padrões descritos pelos guias do Cade e da OCDE. O sistema não acusa ninguém: gera um indício com os números que o justificam, e quem decide é uma pessoa do compliance.

**Métrica de sucesso:** com o cenário de demonstração, cada regra (R1, R2 e R3) gera exatamente o alerta esperado, e mudar um único preço faz o alerta correspondente desaparecer.

## Jornadas

1. **Comprador**
   1. Entra no sistema e cria uma cotação com itens, quantidades, categoria, prazo e ao menos dois fornecedores convidados.
   2. Até o prazo, vê só quantas propostas chegaram.
   3. No encerramento, vê o ranking, o vencedor e avalia o vencedor de 1 a 5.
2. **Fornecedor**
   1. Faz o próprio cadastro com CNPJ válido.
   2. Vê os convites e envia preço unitário de todos os itens mais o frete. O total é calculado no servidor.
   3. Pode alterar a proposta até o prazo.
   4. Depois do prazo, vê só se venceu ou não, nunca os valores ou nomes dos concorrentes.
3. **Encerramento**
   1. Quando o prazo passa, a cotação encerra pelo relógio do banco.
   2. O motor de regras define o vencedor: menor total, com desempate fixo.
   3. O motor analisa o histórico da categoria e grava os alertas sem duplicar e sem mexer na triagem já feita.
4. **Compliance**
   1. Abre a fila de alertas, filtra por status e regra, e abre as evidências e as cotações envolvidas.
   2. Muda o status para Em análise, Descartado ou Procedente. Nos dois últimos, a justificativa é obrigatória.
   3. Cada decisão fica no histórico.
5. **Demonstração:** na tela de login, o botão de demonstração abre os perfis fictícios (comprador, compliance e um fornecedor), que entram com as mesmas permissões de um login normal.

## Critérios de aceite (resumo)

Cada linha resume uma história do PRD. Os casos completos, com os valores calculados à mão, estão no PRD.

| História | O sistema aceita a entrega quando |
|---|---|
| H1 Cadastro do fornecedor | cria conta de fornecedor com CNPJ válido; recusa "CNPJ inválido" e "CNPJ já cadastrado"; não há como escolher outro perfil |
| H2 Acesso por perfil | cada papel vê só a própria área; o papel vem do banco, nunca do cliente |
| H3 Criar cotação | exige ao menos 1 item com quantidade inteira positiva, prazo futuro ("O prazo deve ser futuro") e ao menos 2 convidados |
| H4 Acompanhar com sigilo | cotação aberta mostra só a quantidade de propostas; encerrada mostra todas as propostas e o vencedor; comprador nunca vê alertas |
| H5 Ver convites | o fornecedor convidado vê itens e prazo; o não convidado não recebe nenhum dado |
| H6 Enviar proposta | todos os itens com preço > 0 e frete ≥ 0; total calculado no servidor (10 × R$ 12,35 + 3 × R$ 0,10 + R$ 5,00 = 12.880 centavos) |
| H7 Corrigir proposta | altera até o prazo; depois do prazo, recusa, inclusive pela API |
| H8 Resultado sigiloso | o fornecedor vê só "venceu" ou "não venceu", no detalhe e na lista de convites |
| H9 Encerramento | menor total vence; desempate por avaliação, depois pela alteração mais antiga, depois pelo menor id; vencedor nunca muda; reprocessar não altera nada |
| H10 R3 | ≥ 3 propostas e CV populacional estritamente < 1% (R$ 1.000, 1.002 e 1.004 geram alerta com CV 0,1630%) |
| H11 R1 | ≥ 5 participações sem vitória, ≥ 80% delas entre 5% e 20% acima do vencedor, extremos inclusos |
| H12 R2 | ≥ 6 cotações seguidas com o mesmo grupo de ≥ 3 fornecedores, todos vencendo, sem vencedor repetido em sequência |
| H13 Alertas confiáveis | sem duplicar alerta, triagem preservada no reprocessamento, texto neutro ("indício") |
| H14 Fila do compliance | filtros por status e regra; detalhe com todas as propostas; outros papéis não veem alertas |
| H15 Triagem | justificativa obrigatória para Descartado e Procedente; histórico com autor, data e status |
| H16 Avaliação | nota inteira de 1 a 5, só do comprador dono, só em cotação com vencedor, uma vez |
| H17 Demonstração | um botão abre os perfis fictícios (comprador, compliance e um fornecedor); desligada, some e a ação é recusada; nenhuma senha no navegador nem no repositório |

A rastreabilidade entre critério e teste está em [`docs/revisao.md`](revisao.md).

## Alternativa considerada

O protótipo ([`docs/prototipo/index.html`](prototipo/index.html)) comparou duas formas de mostrar o resultado ao fornecedor:
- **Versão A:** só "venceu" ou "não venceu".
- **Versão B:** a posição no ranking, por exemplo "2º de 4".

Ficou a Versão A, porque a posição revelaria quantas empresas participaram e onde cada uma ficou, e isso ajuda um acordo entre fornecedores a conferir se foi cumprido. As demais alternativas técnicas e o motivo de cada escolha estão em [`docs/tradeoffs.md`](tradeoffs.md).

## Fora do escopo

- R4 (supressão de propostas) e qualquer regra além de R1 a R3.
- Machine learning, score de risco e limites configuráveis.
- Ação automática contra fornecedor.
- Multi-tenant e cadastro público de comprador ou compliance.
- Importação de histórico e integração com o Mercado Eletrônico ou com a Sefaz.
- E-mail e notificações.
- Leilão e lances.
- Compra dividida por item.
- Prazo de entrega e múltiplas moedas.
- Pedido, nota fiscal e pagamento.
- Dashboards, gráficos e relatórios exportáveis.
- Aplicativo móvel.

A lista completa está no PRD.
