# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Sabinnie e Briehant · **Revisão:** 12/12/2026 · **Atualização:** 15/12/2026

## O que foi feito

Não encontramos entregas. O branch `aluno/sabinnie-briehant` está igual à `main`, e não há fork nem pull request.

## O que falta

- Aula 03: PRD e mini design doc da funcionalidade escolhida.
- Aula 04: protótipo navegável feito a partir do PRD.

## Recomendações didáticas

1. **Comecem pelo PRD (Aula 03).** Ele não precisa ser longo. Precisa ter: objetivo, contexto, 2 ou 3 histórias com critérios de aceite (Dado/Quando/Então), perguntas em aberto e fora do escopo.
2. **Usem o mapeamento da Aula 04** para pedir o protótipo ao Claude Design:
   - histórias → fluxo;
   - critérios de aceite → estados de tela;
   - perguntas em aberto → alternativas;
   - fora do escopo → restrição.
3. Ponto de partida para o prompt:
   ```
   Com base no PRD em anexo, crie um protótipo clicável para [CELULAR /
   DESKTOP] com o fluxo completo:
   1. [PASSO DA HISTÓRIA 1]
   2. [PASSO DA HISTÓRIA 2]
   3. [ESTADO FINAL]
   Inclua os estados: [VAZIO], [ERRO], [ESTADO DO CRITÉRIO DE ACEITE].
   Crie duas alternativas para [PERGUNTA EM ABERTO], cada uma em uma
   prancheta separada.
   Não desenhe [ITEM FORA DO ESCOPO].
   ```
4. **Organizem a entrega** em `sabinnie-briehant/docs/` (`prd.md`, `design.md` e `prototipo/` com o HTML exportado ou o link do Claude Design) e façam push neste branch.
5. Se houver dificuldade de acesso ao GitHub ou ao Claude Design, falem com o professor. Uma dupla pode usar a conta da outra.

## Resumo

Nenhuma entrega no repositório até agora. Comecem pelo PRD curto e usem o mapeamento da Aula 04 para chegar ao protótipo.

## Atualização: 15/12/2026

Revisão dos commits feitos depois do feedback, até `d84f574` (14/12).

**Atendido**
- **Aula 03:** o PRD do Radar de Aderência de Prospects com IA traz objetivos, contexto, regra de pontuação, 10 histórias com critérios de aceite, perguntas em aberto e fora do escopo. Há também um design doc em `sabinnie-briehant/docs/`.
- **Aula 04, protótipo:** link do Claude Design, `Main.dc.html`, `canvas.json` e o HTML exportado (`prototipo.html`), além de um README com o fluxo e CNPJs de teste.
  - **fluxo:** prospecção (H1) → qualificação (H2 a H7) → ranking (H8 a H10);
  - **estados:** nenhuma empresa encontrada, consulta de CNPJ em andamento, falha na consulta (preenchimento manual e "dados incompletos a revisar"), CNPJ inapto, dígito verificador inválido e IA indisponível (justificativa gerada pela regra);
  - os valores provisórios das perguntas em aberto aparecem no README do protótipo.
- A organização está correta: tudo em `sabinnie-briehant/docs/` e neste branch.

**Ainda falta**
- **Duas alternativas lado a lado** para uma pergunta em aberto, cada uma em uma prancheta. Boas candidatas: a 5 (opções da faixa de volume) ou a forma de mostrar o score base e o score atual no ranking.
- **Nota de decisão** na prancheta com a alternativa escolhida, também registrada no PRD.
- **Registro do teste de clique.** Por exemplo, a tarefa "qualifique a empresa 11.222.333/0001-81 e encontre-a no ranking".

**Resumo da atualização:** a dupla saiu do zero e entregou PRD, design e um protótipo com bons estados. Faltam as alternativas, a nota de decisão e o teste de clique.
