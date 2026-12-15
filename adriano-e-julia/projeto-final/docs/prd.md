# PRD: Bid Shield, detector de conluio em cotações

## Dados do projeto

| Campo | Valor |
|---|---|
| Nome | Bid Shield: detector de conluio em cotações |
| Versão | 0.2 (backend entregue, telas em andamento) |
| Equipe | Adriano (backend: motor de regras, Supabase e Server Actions) e Julia (frontend: telas e componentes) |
| Público-alvo | Empresa compradora (compradores e área de compliance) e seus fornecedores |
| Responsável | Preencher |
| Contexto acadêmico | Laboratório da Aula 10 do curso ADA em parceria com o Mercado Eletrônico |

## Objetivos

1. Permitir que um comprador faça cotações fechadas com fornecedores convidados, de ponta a ponta, dentro do sistema.
2. Permitir que fornecedores enviem propostas seladas, que nenhum outro participante vê antes do prazo.
3. Analisar automaticamente o histórico de cada categoria a cada cotação encerrada e gerar alertas explicáveis de possível conluio.
4. Dar à área de compliance, e somente a ela, uma fila de alertas para triagem com justificativa registrada.

**Métrica de sucesso do laboratório:** com os dados de demonstração (seed), cada regra (R1, R2 e R3) gera exatamente o alerta esperado, e mudar um único preço faz o alerta correspondente desaparecer.

## Contexto

Em compras B2B, um cartel entre fornecedores faz a empresa pagar mais sem perceber. Cada cotação isolada parece legítima, e o padrão só aparece no histórico. Os guias do Cade e da OCDE sobre *bid rigging* (ver Referências) descrevem padrões recorrentes: propostas de cobertura, rodízio de vencedores e preços combinados. Hoje essa análise, quando existe, é manual e feita depois do fato.

O sistema gera alertas com as evidências numéricas que os justificam. Quem decide se um alerta procede é o compliance.

## Premissas e limitações

- Existe uma única empresa compradora. Não há multi-tenant.
- Perfis: comprador, compliance e fornecedor. Cada usuário tem exatamente um perfil.
- O fornecedor faz auto-cadastro. Comprador e compliance são criados por seed ou convite, sem cadastro público.
- **O app publicado é uma demonstração com dados fictícios.** Empresas, pessoas, CNPJs e preços do cenário de demonstração são inventados. Nenhum dado real deve ser cadastrado nele, porque o acesso de demonstração (H17) fica aberto a quem tiver a URL.
- Fornecedores só participam de cotações para as quais foram convidados.
- Valores monetários em reais, armazenados como centavos inteiros.
- Horários armazenados em UTC e exibidos em `America/Sao_Paulo`.
- O encerramento ocorre quando o prazo passa. O processamento (vencedor e detecção) pode acontecer alguns instantes depois, quando o sistema é acessado (ver `docs/design.md`).
- **Vencedor:** menor total. Em empate de total, vence o fornecedor com a maior avaliação na categoria (quem não tem avaliação fica atrás de quem tem). Persistindo o empate, vence a proposta cuja última alteração é a mais antiga e, por fim, o menor identificador do fornecedor.
- **Avaliação na categoria:** média das notas (1 a 5) que o fornecedor recebeu ao vencer cotações daquela categoria. Usada só para desempatar total igual.
- **O vencedor não muda depois de definido**, mesmo que as avaliações mudem depois.
- A detecção considera apenas cotações encerradas com vencedor, da mesma categoria.
- "Participar" de uma cotação significa ter enviado proposta, não apenas ter sido convidado.
- Limites das regras são fixos e versionados no código:

| Regra | Limites |
|---|---|
| R1 Cobertura | ≥ 5 participações; nunca venceu; em ≥ 80% delas ficou entre 5% e 20% acima do vencedor, **extremos inclusos** |
| R2 Rodízio | ≥ 6 cotações consecutivas com o mesmo grupo de participantes e sem vencedor repetido em sequência (uma troca de grupo ou um vencedor repetido começam um trecho novo); grupo com ≥ 3 fornecedores; todos do grupo venceram ao menos uma vez no trecho |
| R3 Preços próximos | ≥ 3 propostas na cotação; coeficiente de variação populacional **estritamente menor** que 1% |

Diferença percentual na R1: `(total_proposta − total_vencedor) / total_vencedor`.

## Histórias com critérios de aceite

### F1. Cadastro e acesso

**H1. Como fornecedor, quero me cadastrar para receber convites de cotação.**
- Dado um visitante na tela de cadastro, quando ele informa e-mail, senha, razão social e um CNPJ com dígitos verificadores válidos, então a conta é criada com perfil fornecedor e ele é levado ao painel do fornecedor.
- Dado um CNPJ com dígito verificador inválido, quando o formulário é enviado, então o cadastro é recusado com a mensagem "CNPJ inválido" junto ao campo.
- Dado um CNPJ já cadastrado, quando o formulário é enviado, então o cadastro é recusado com a mensagem "CNPJ já cadastrado".
- Dado o cadastro público, quando qualquer pessoa se cadastra, então não existe forma de escolher o perfil comprador ou compliance.

**H2. Como usuário, quero entrar no sistema e ver apenas as telas do meu perfil.**
- Dado um usuário autenticado, quando ele entra, então é redirecionado ao painel do seu perfil.
- Dado um fornecedor autenticado, quando ele acessa a URL de uma tela de comprador ou de compliance, então o acesso é negado e nenhum dado é exibido.
- Dado um visitante não autenticado, quando ele acessa qualquer tela interna, então é redirecionado ao login.

### F2. Cotação (comprador)

**H3. Como comprador, quero criar uma cotação e convidar fornecedores.**
- Dado um comprador, quando ele informa título, categoria, prazo futuro, ao menos 1 item com quantidade inteira maior que zero e ao menos 2 fornecedores convidados, então a cotação é criada com status "aberta".
- Dado um prazo no passado ou no instante atual, quando o formulário é enviado, então a criação é recusada com a mensagem "O prazo deve ser futuro".
- Dado um item com quantidade zero ou negativa, quando o formulário é enviado, então a criação é recusada indicando o item.
- Dado menos de 2 fornecedores convidados, quando o formulário é enviado, então a criação é recusada.

**H4. Como comprador, quero acompanhar minhas cotações sem quebrar o sigilo das propostas.**
- Dado uma cotação aberta, quando o comprador a abre, então ele vê quantas propostas foram enviadas, mas não vê valores nem quais fornecedores enviaram.
- Dado uma cotação encerrada, quando o comprador a abre, então ele vê todas as propostas com total, frete e preços por item, e o vencedor destacado.
- Dado um comprador, quando ele navega no sistema, então nenhuma tela ou resposta mostra alertas de conluio.

### F3. Proposta (fornecedor)

**H5. Como fornecedor, quero ver as cotações para as quais fui convidado.**
- Dado um fornecedor convidado, quando ele abre o painel, então vê a cotação com itens, quantidades e prazo.
- Dado um fornecedor não convidado, quando ele acessa a URL ou a API da cotação diretamente, então nenhum dado da cotação é retornado.

**H6. Como fornecedor, quero enviar uma proposta completa.**
- Dado uma cotação aberta, quando o fornecedor informa preço unitário maior que zero para **todos** os itens e frete maior ou igual a zero, então a proposta é salva e o total é calculado pelo servidor como Σ(quantidade × preço unitário) + frete, em centavos.
- Exemplo: 10 un × R$ 12,35 + 3 un × R$ 0,10 + frete R$ 5,00 → total de R$ 128,80 (12.880 centavos).
- Dado um item sem preço, quando a proposta é enviada, então ela é recusada indicando o item faltante.
- Dado um total enviado pelo cliente, quando a proposta é salva, então o servidor ignora esse valor e recalcula.

**H7. Como fornecedor, quero corrigir minha proposta até o prazo.**
- Dado uma cotação aberta e uma proposta já enviada, quando o fornecedor altera um preço, então a proposta é atualizada e o horário de última alteração muda.
- Dado o prazo vencido, quando o fornecedor tenta enviar ou alterar a proposta (inclusive pela API), então a operação é recusada.

**H8. Como fornecedor, quero saber o resultado sem ver o preço dos concorrentes.**
- Dado uma cotação encerrada, quando o fornecedor a abre, então ele vê apenas se a sua proposta venceu ou não.
- Dado qualquer momento, quando o fornecedor acessa a cotação, então nunca vê propostas, valores ou nomes de outros fornecedores.

### F4. Encerramento

**H9. Como comprador, quero que a cotação seja encerrada no prazo com o vencedor definido.**
- Dado uma cotação cujo prazo passou, quando o sistema a processa, então o status passa a "encerrada" e o vencedor é a proposta de menor total.
- Dado duas propostas com o mesmo total e avaliações 4,50 e 3,00 na categoria, quando o vencedor é definido, então vence a de avaliação 4,50.
- Dado duas propostas com o mesmo total, uma de fornecedor avaliado e outra de fornecedor sem avaliação, quando o vencedor é definido, então vence o fornecedor avaliado.
- Dado duas propostas com o mesmo total e a mesma avaliação (ou ambas sem avaliação), quando o vencedor é definido, então vence a de última alteração mais antiga.
- Dado uma cotação já encerrada com vencedor, quando as avaliações da categoria mudam e o processamento roda de novo, então o vencedor continua o mesmo.
- Dado uma cotação encerrada sem propostas, quando é processada, então fica "encerrada sem vencedor" e não entra na detecção.
- Dado uma cotação já processada, quando o processamento roda de novo, então nada muda (idempotência).

### F5. Detecção de conluio

**H10. R3: preços próximos demais.**
- Dado uma cotação encerrada com propostas de R$ 1.000,00, R$ 1.002,00 e R$ 1.004,00 (CV ≈ 0,16%), quando a detecção roda, então um alerta R3 é gerado citando a cotação e o CV calculado.
- Dado três propostas de mesmo valor (CV = 0), quando a detecção roda, então um alerta R3 é gerado.
- Dado uma cotação com apenas 2 propostas, quando a detecção roda, então a R3 não se aplica.
- Dado CV exatamente igual a 1%, quando a detecção roda, então nenhum alerta R3 é gerado.

**H11. R1: proposta de cobertura.**
- Dado um fornecedor com 5 participações, nenhuma vitória e 4 delas (80%) entre 5% e 20% acima do vencedor, quando a detecção roda, então um alerta R1 é gerado com as cotações e a diferença média das participações na faixa.
- Dado o mesmo cenário com apenas 4 participações, quando a detecção roda, então nenhum alerta R1 é gerado.
- Dado uma diferença de exatamente 5,00% ou 20,00%, quando a detecção roda, então ela conta dentro da faixa.
- Dado um fornecedor que venceu ao menos uma vez, quando a detecção roda, então nenhum alerta R1 é gerado para ele.

**H12. R2: rodízio de vencedores.**
- Dado 6 cotações consecutivas (ordenadas por data de encerramento) com o grupo {A, B, C} e vencedores A, B, C, A, B, C, quando a detecção roda, então um alerta R2 é gerado com o grupo e as 6 cotações.
- Dado o mesmo cenário com um vencedor repetido em sequência, quando a detecção roda, então nenhum alerta R2 é gerado.
- Dado uma cotação com grupo diferente no meio da sequência, quando a detecção roda, então a sequência é interrompida e analisada em trechos separados.
- Dado um grupo de apenas 2 fornecedores alternando, quando a detecção roda, então nenhum alerta R2 é gerado.
- Dado vencedores A, A, B, C, A, B, C, A, B, C com o mesmo grupo, quando a detecção roda, então um alerta R2 é gerado para as 9 cotações a partir do segundo A, porque a repetição inicial só começa um trecho novo.

**H13. Alertas confiáveis e neutros.**
- Dado um alerta já existente, quando a detecção roda de novo sobre o mesmo histórico, então o alerta não é duplicado e seu status de triagem é preservado.
- Dado um alerta R1 para um fornecedor, quando ele perde mais uma cotação e a detecção roda de novo, então o mesmo alerta é atualizado com as cotações e as evidências novas, sem criar outro na fila.
- Dado qualquer alerta, quando é exibido, então o texto descreve o padrão e os números como indício, sem afirmar que houve cartel.

### F6. Triagem (compliance)

**H14. Como compliance, quero uma fila de alertas para analisar.**
- Dado um usuário de compliance, quando ele abre o painel, então vê os alertas com regra, categoria, fornecedores, cotações, evidências e status, podendo filtrar por status e regra.
- Dado um alerta, quando o compliance abre o detalhe, então vê as cotações envolvidas com todas as propostas.

**H15. Como compliance, quero registrar minha decisão sobre cada alerta.**
- Dado um alerta "Novo", quando o compliance o move para "Em análise", então o status muda sem exigir justificativa.
- Dado um alerta, quando o compliance o marca como "Descartado" ou "Procedente" sem justificativa, então a mudança é recusada.
- Dado qualquer mudança de status, quando é salva, então fica registrada no histórico com autor, data, status anterior, novo status e justificativa.
- Dado um comprador ou fornecedor, quando ele tenta acessar alertas por URL ou API, então nenhum dado é retornado.

### F7. Avaliação do fornecedor (comprador)

**H16. Como comprador, quero avaliar o fornecedor vencedor para que o histórico de desempenho desempate cotações futuras.**
- Dado uma cotação encerrada com vencedor e ainda sem avaliação, quando o comprador dono dá uma nota inteira de 1 a 5, então a avaliação é salva para aquele fornecedor naquela categoria.
- Dado uma nota fora do intervalo de 1 a 5, quando o comprador envia, então a avaliação é recusada com a mensagem "A nota deve ser de 1 a 5".
- Dado uma cotação aberta, sem vencedor ou já avaliada, quando o comprador tenta avaliar, então a avaliação é recusada.
- Dado um fornecedor com notas 5, 4 e 3 na categoria, quando sua avaliação é calculada, então ela é 4,00.
- Dado um fornecedor ou compliance, quando tenta avaliar, então a ação é recusada.

### F8. Demonstração

**H17. Como apresentador, quero entrar com um clique como um dos usuários fictícios do cenário, para demonstrar os três perfis sem digitar senhas.**
- Dado o acesso de demonstração habilitado, quando alguém abre a tela de login, então vê a seção "Acesso de demonstração" com um botão para o comprador, um para o compliance e um para cada fornecedor do cenário, cada um com nome e perfil.
- Dado um clique em um desses botões, quando a ação termina, então a pessoa está autenticada como aquele usuário e é levada ao painel do perfil dele, com as mesmas permissões de um login normal.
- Dado o acesso de demonstração desabilitado, quando alguém abre a tela de login, então a seção não aparece e a ação de entrar como demonstração é recusada.
- Dado o cenário restaurado, quando o compliance abre a fila, então encontra exatamente um alerta R1, um R2 e um R3, todos com status Novo.
- Dado qualquer usuário de demonstração, quando a página é inspecionada, então nenhuma senha aparece no navegador nem no repositório.

## Protótipo e decisões de interação

O protótipo navegável das telas está em [`docs/prototipo/index.html`](prototipo/index.html). Abra o arquivo no navegador; ele não precisa de servidor. As telas reais (F1 a F8 do plano) seguem esse protótipo.

Decisões que o protótipo tomou:

- **Sigilo visível:** a marca do app diz "Cotação fechada. Proposta lacrada até o prazo.", e a cotação aberta mostra ao comprador só quantas propostas chegaram (H4).
- **Resultado para o fornecedor:** o protótipo tem duas alternativas, a Versão A ("venceu / não venceu") e a Versão B (posição no ranking). A decisão proposta é a **Versão A**, porque a posição revelaria quantas empresas participaram e onde cada uma ficou, o que ajuda um acordo entre fornecedores a conferir se foi cumprido (H8). Ver a pergunta em aberto 4.
- **Triagem:** mudar o status do alerta registra autor, data e justificativa no histórico. A justificativa é opcional para "Em análise" e obrigatória para "Descartado" e "Procedente" (H14, H15).
- **Avaliação:** de 1 a 5 estrelas, só na cotação encerrada com vencedor (H16).
- **Demonstração:** a tela de login tem a seção "Acesso de demonstração", com um botão por perfil fictício (H17).
- **Acesso negado:** tela própria com a mensagem "Acesso negado", sem revelar se o item existe.
- **Estado de carregamento:** a aplicação real exibe estados durante o envio da proposta e a leitura de alertas/convites. O protótipo histórico passa a representar essas esperas na documentação visual; a apresentação deve distinguir o comportamento do stub do ambiente real.

## Perguntas em aberto

1. O instrutor aceita a stack mista (TypeScript e Python), com o `pytest` limitado ao motor de regras? **Parte técnica respondida em 13/12/2026:** o *spike* (tarefa 0.2) confirmou que a função Python roda na Vercel no mesmo projeto Next.js (`/api/motor/saude` e `/api/motor/detectar` publicados). Falta só o aceite do instrutor.
2. O mínimo de convidados por cotação deve ser 2 ou 3? Com 2 convidados, a R3 nunca se aplica.
3. O atraso entre o prazo e o processamento (encerramento "sob leitura") é aceitável para a demonstração?
4. O fornecedor deve ver a posição no ranking (por exemplo, "2º de 4") ou só "venceu / não venceu"? A decisão atual é só "venceu / não venceu" (Versão A do protótipo, com o motivo na seção "Protótipo e decisões de interação"). Falta validar com o instrutor e com o Mercado Eletrônico. Se mudar para o ranking, o contrato das ações muda.
5. Por quanto tempo manter alertas descartados?

## Fora do escopo

- Regra R4 (supressão de propostas) e qualquer regra além de R1 a R3
- Machine learning, score de risco por fornecedor e limites configuráveis pela interface
- Ação automática contra fornecedores (bloqueio, suspensão, notificação)
- Multi-tenant (várias empresas compradoras)
- Cadastro público de comprador ou compliance; aprovação de cadastro de fornecedor
- Importação de histórico (JSON/CSV) e integração com a API do Mercado Eletrônico ou da Sefaz
- E-mail, notificações push, chat e negociação
- Leilão reverso, lances e rodadas de negociação
- Compra dividida por item entre fornecedores
- Prazo de entrega, condições de pagamento, impostos e múltiplas moedas
- Pedido de compra, nota fiscal e pagamento
- Recuperação de senha customizada, além do fluxo padrão do Supabase
- Comentário em texto na avaliação, edição de nota já dada e exibição da média para o próprio fornecedor
- Dashboards, gráficos e relatórios exportáveis
- Aplicativo móvel

## Referências

- CADE. *Combate a Cartéis em Licitações: Guia Prático para Agentes de Contratação*. Disponível em: https://cdn.cade.gov.br/Portal/centrais-de-conteudo/publicacoes/guia-combate-a-carteis-em-licitacoes/Guia-Combate-a-Carteis-em-Licitacoes.pdf.
- OCDE. *OECD Guidelines for Fighting Bid Rigging in Public Procurement: 2025 Update*. Disponível em: https://www.oecd.org/en/publications/oecd-guidelines-for-fighting-bid-rigging-in-public-procurement-2025-update_cbe05a56-en/full-report.
