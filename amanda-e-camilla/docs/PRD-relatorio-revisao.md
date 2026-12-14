# Relatório de revisão do PRD — v1.0 → v2.0

**Data:** 14/12/2026 · **Referências:** `docs/PRD.md` (v2.0), `prototipo/artefatos/*.dc.html`, `prototipo/html/desapega-ai-prototipo.html` e `feedback-aula-04.md`.

---

## A. O que foi mantido

- Estrutura geral: dados do projeto, objetivo, contexto, histórias, perguntas em aberto e fora do escopo.
- Objetivos e texto de contexto (com ajustes de redação).
- Premissas da v1.0, que viraram as regras RN01 a RN04 e RN07.
- Identificadores US01 a US14, Q01 a Q20 e FS01 a FS15. Nenhum identificador foi apagado ou reaproveitado.
- Fora do escopo sem alteração: FS04, FS05, FS07 a FS13 e FS15.
- Perguntas ainda sem resposta: Q08, Q10, Q11, Q12, Q13, Q16, Q17, Q18 e Q20.

## B. O que foi alterado

### Histórias revisadas (US01 a US14)

| **ID** | **Alteração** |
| ------ | ------------- |
| US01 | Inclusão das mensagens de erro do protótipo, da senha mínima de 8 caracteres e da tela "Conta criada". |
| US02 | Inclusão das mensagens reais do protótipo. |
| US03 | Inclusão da confirmação antes de publicar, da prévia do anúncio, do limite de 5 fotos e do resumo de erros. |
| US04, US05 | Inclusão dos rótulos "Quero vender" e "Quero doar", das mensagens de erro e do aviso "Grátis". |
| US06 | Registro de que o protótipo abre o formulário vazio (⚠ ajustar). |
| US07 | Inclusão dos textos e botões da confirmação de exclusão. |
| US08 | Comportamento confirmado: o anúncio indisponível sai da listagem pública. |
| US09 | Distinção entre vitrine pública (sem login) e listagem logada. |
| US10 | A busca considera nome e descrição; estado vazio documentado. |
| US11 | Inclusão do botão "Limpar filtros". |
| US12 | Inclusão de frete, anunciante, botões de compra e de doação. |
| US13 | Reescrita: pergunta pela plataforma com resposta por e-mail, mais WhatsApp autorizado. Substitui o contato genérico. |
| US14 | Inclusão do resumo, das ações e do estado vazio. |

### Novas histórias

US15 (frete no anúncio), US16 (favoritos), US17 (Imperdíveis), US18 (sugestões), US19 (carrinho), US20 (entrega ou retirada), US21 (finalização), US22 (pagamento simulado), US23 (pedido de doação), US24 (Meus pedidos), US25 (avisos), US26 (perfil), US27 (edição de perfil e senha), US28 (exclusão de conta) e US29 (sair).

### Novas seções

- Público-alvo (4), regras de negócio RN01 a RN31 (5.2), requisitos funcionais por módulo (7), requisitos não funcionais (8), fluxos principais (9), referência ao protótipo (12) e rastreabilidade (13).
- Os critérios de aceitação passaram a citar os rótulos e as mensagens exatos do protótipo, para permitir o teste.

### Fora do escopo

| **ID** | **Antes** | **Agora** |
| ------ | --------- | --------- |
| FS01 | Sem transações financeiras | Sem pagamento **real**. A simulação está no escopo. |
| FS02 | Logística por conta dos usuários | Sem transportadora e sem cálculo automático de frete. A escolha entre entrega e retirada e o frete informado pelo vendedor estão no escopo. |
| FS03 | Comunicação por canais externos | Sem chat em tempo real. A pergunta com resposta por e-mail está no escopo. |
| FS06 | Sem recomendações | "Sugeridos pra você" está no escopo; recomendação por IA, não. |
| FS14 | Sem alertas de preço | O aviso de baixa de preço dentro da plataforma está no escopo. Push, central de notificações e alertas de novos produtos, não. |

### Questões

- **Resolvidas:** Q01, Q02, Q05, Q06, Q07, Q09, Q15 e Q19 (pelo protótipo); Q21 a Q24 (pelas decisões da equipe nesta revisão).
- **Parcialmente resolvidas:** Q03, Q04 e Q14.
- **Novas pendências:** Q25 a Q34.

### Outras correções

- A seção 6 da v1.0 ("a ser produzido na Aula 04") foi substituída pela referência ao protótipo.
- Os termos foram padronizados: "anunciante", "interessado/comprador", "anúncio" e "modalidade".

## C. O que continua pendente

**Decisões de negócio**

- **Q26 — Frete de doação com entrega:** está definido que se cobra somente o frete, "de acordo com a distância". Falta definir quem calcula esse valor. Se for o sistema, a regra "sem cálculo automático de frete" muda. Também falta definir se esse frete passa pela simulação de pagamento.
- **Q29 — Status do pedido:** além de "Pagamento aprovado", quais outros status existem? Quem os altera?
- **Q14 — Reserva:** duração e liberação. Falta definir se, após o pagamento aprovado, o anúncio fica indisponível automaticamente.
- **Q25:** validação do campo de frete (pode ser R$ 0?).
- **Q28:** campos de cada forma de pagamento simulado e se haverá simulação de pagamento recusado.
- **Q03:** canal de aviso ao anunciante.
- **Q27:** critério das sugestões.
- **Q30:** visão do anunciante sobre os pedidos recebidos.
- **Q04, Q31, Q32, Q33 e Q34**, além das pendências herdadas: Q08, Q10, Q11, Q12, Q13, Q16, Q17, Q18 e Q20.

**Ajustes no protótipo (decisões aprovadas que ainda não aparecem nele)**

1. Campo de frete no formulário de anúncio de venda.
2. Escolha entre entrega e retirada por item no carrinho e no pedido de doação, com CEP só para entrega.
3. Remoção do texto "O Desapega Aí não cobra taxas nem processa pagamentos", que contradiz o pagamento simulado.
4. Etapa de pagamento simulado (Pix, cartão de crédito, cartão de débito e boleto) com "Pagamento aprovado".
5. Tela "Meus pedidos" com status e item no menu.
6. "Editar" abrindo o formulário preenchido.
7. WhatsApp autorizado visível na página do produto.
8. Chip "Esporte e lazer" no filtro de categorias (a categoria existe no formulário, mas não no filtro).
9. Inconsistência de login: a exportação aceita qualquer credencial, e o PRD exige mensagem para credenciais inválidas.

**Documentação relacionada**

- ~~O `TechDesign.md` precisa ser revisado.~~ **Concluído:** o `TechDesign.md` foi atualizado para a v2.0 em 14/12/2026, alinhado a este PRD. As decisões técnicas que dependem de questões em aberto estão listadas na seção 7 dele.

## Funcionalidades do protótipo que não estavam no PRD v1.0

Favoritos com contador; Imperdíveis (baixa de preço dos favoritos); Sugeridos pra você; carrinho com frete por item; finalização do pedido com WhatsApp, CEP e recado; pedido de doação ("Quero a doação"); reserva do anúncio após o pedido; pergunta ao anunciante com perguntas rápidas; avisos ao anunciante; confirmação de cadastro por e-mail; confirmação antes de publicar e prévia do anúncio; perfil, edição de perfil, troca de senha e exclusão de conta; opção de exibir o WhatsApp; saída da conta; link "Esqueci minha senha" (sem fluxo).
