# Laboratório: miniaplicação de ponta a ponta

Este laboratório reúne tudo o que vimos no módulo em uma única entrega: uma **miniaplicação documentada e testada**, com código gerado e revisado com IA. Ele é **cumulativo**: a especificação, o protótipo, o plano e a implementação foram construídos nas aulas anteriores, e a Aula 10 serve para concluir pendências, fazer a revisão final, documentar e apresentar. Neste material estão o enunciado, o mapa dos artefatos, o roteiro com tempos sugeridos, as práticas de documentação e de commits que usaremos e os critérios de avaliação.

## O desafio

Em duplas, construam uma miniaplicação web ou de linha de comando que resolva um problema pequeno e real. O escopo precisa caber no tempo do laboratório: **uma funcionalidade principal**, bem feita, vale mais que várias funcionalidades pela metade.

Sugestões de tema:

| Miniaplicação | Funcionalidade principal |
|---------------|--------------------------|
| Divisor de contas | Dividir uma conta entre pessoas, com gorjeta e itens individuais |
| Controle de empréstimos de livros | Registrar empréstimo e devolução, listar atrasados |
| Lista de desejos | Adicionar, alternar e mover itens para o carrinho (continuação das Aulas 07 a 09) |
| Validador de documentos | Validar CPF, CNPJ e CEP com mensagens claras de erro |
| Agenda de plantão | Distribuir plantões entre pessoas respeitando folgas |

### Entregáveis

Ao final, o repositório da dupla deve conter:

1. **Especificação** em `docs/spec.md`: o quê, por quê, jornadas, critérios de aceite e fora do escopo (Aulas 03 e 07).
2. **Mini design doc** em `docs/design.md`: objetivos, não objetivos, design e pelo menos uma alternativa considerada (Aula 03).
3. **Protótipo** da tela principal, com o link ou a exportação em `docs/prototipo/` (Aula 04). Aplicações de linha de comando podem substituir o protótipo por exemplos de uso.
4. **Plano** em `docs/plano.md`, com tarefas pequenas (Aula 08). O Superpowers salva o plano em `docs/superpowers/plans/`: copiem o arquivo revisado para `docs/plano.md`.
5. **Código com testes** automatizados, todos passando (Aulas 05, 06 e 09).
6. **README** nas quatro formas do Diátaxis: tutorial rápido, guia de uso, referência e explicação (este material).
7. **Histórico de commits** no padrão Conventional Commits (este material).
8. **Relatório de revisão** em `docs/revisao.md`: o que vocês rejeitaram ou corrigiram do que o agente propôs, e por quê (Aula 02).

## De onde vem cada parte

O laboratório foi construído ao longo do módulo. Antes de começar a Aula 10, confiram o que já existe no repositório da dupla:

| Artefato | Aula | Onde fica |
|----------|------|-----------|
| PRD e mini design doc | 03 | `docs/prd.md` e `docs/design.md` |
| Protótipo (ou exemplos de uso) | 04 | `docs/prototipo/` |
| Especificação e constituição do projeto | 07 | `docs/spec.md` e `docs/constituicao.md` |
| Plano de tarefas | 08 | `docs/plano.md` |
| Código, testes e registros de revisão por tarefa | 09 | Código, `tests/` e `docs/revisao.md` |

## Roteiro da Aula 10 (2h30)

| Tempo | Etapa | Aula de referência | Saída |
|-------|-------|-------------------|-------|
| 0:00 – 0:15 | Alinhamento: artefatos, checklist de entrega e critérios de avaliação | — | Lista de pendências da dupla |
| 0:15 – 0:50 | Conclusão das pendências de implementação | 05, 06, 09 | Código e testes |
| 0:50 – 1:10 | Revisão final independente | 02 | `docs/revisao.md` |
| 1:10 – 1:40 | README e conferência do histórico de commits | Este material | `README.md` |
| 1:40 – 2:20 | Apresentações | — | Demonstração e saída do `pytest` ao vivo |
| 2:20 – 2:30 | Autoavaliação e fechamento | — | Autoavaliação individual |

### Roteiro completo, para quem precisa partir do zero

Quem faltou a aulas anteriores e não tem os artefatos pode percorrer o caminho inteiro com escopo reduzido (uma única regra de negócio), combinando com o instrutor no início da aula. Os tempos abaixo são uma referência de proporção entre as etapas e devem ser ajustados para caber antes das apresentações:

| Tempo | Etapa | Aula de referência | Saída |
|-------|-------|-------------------|-------|
| 0:00 – 0:20 | Brainstorming e especificação | 03, 07, 08 | `docs/spec.md` |
| 0:20 – 0:35 | Mini design doc | 03 | `docs/design.md` |
| 0:35 – 0:55 | Protótipo da tela principal | 04 | Protótipo clicável |
| 0:55 – 1:05 | Plano de tarefas e worktree | 08 | `docs/plano.md` |
| 1:05 – 1:55 | Implementação com TDD e revisão por tarefa | 05, 06, 09 | Código e testes |
| 1:55 – 2:10 | Revisão final independente | 02 | `docs/revisao.md` |
| 2:10 – 2:25 | README e ajustes finais | Este material | `README.md` |
| 2:25 – 2:30 | Entrega | — | Link do repositório |

Se o tempo apertar, corte **escopo**, e não **etapas**: é melhor entregar menos funcionalidades com especificação, testes e revisão do que mais funcionalidades sem nenhuma verificação.

## Antes de deixar o agente trabalhar sozinho

Em alguns momentos do laboratório, o agente vai executar várias tarefas seguidas sem que vocês acompanhem cada passo. A documentação do Claude Code sugere cinco perguntas para esses momentos:

1. **O agente sabe o que é "pronto"?** Uma especificação, uma condição de meta ou um teste que precisa passar.
2. **Ele consegue verificar o próprio trabalho?** A suíte de testes, um hook de parada, uma etapa de revisão.
3. **O que ele pode tocar?** Regras de permissão, um worktree, o único branch em que pode enviar commits.
4. **O que o faz parar?** Um limite de turnos ou de gastos.
5. **Para onde vai o resultado e quem aprova?** Um pull request e uma pessoa que decide o merge.

No laboratório, boa parte das respostas já existe: a especificação e os testes definem o pronto, o worktree e o branch da dupla limitam o alcance, e o merge é decisão de vocês. Mesmo assim, escrevam as cinco respostas antes de cada execução autônoma, incluindo o que faz o agente parar.

## Documentando com o Diátaxis

O **Diátaxis**, proposto por Daniele Procida, organiza a documentação técnica em quatro formas, cada uma atendendo a uma necessidade diferente de quem lê. As formas se distribuem em duas dimensões: documentação voltada à **ação** (habilidade prática) ou ao **conhecimento** (teórico), e voltada a **aprender** ou a **aplicar no trabalho**.

| Forma | Orientação | Pergunta que responde | No README do laboratório |
|-------|-----------|------------------------|--------------------------|
| **Tutorial** | Aprendizado | "Como começo?" | Instalar e rodar a aplicação pela primeira vez |
| **Guia prático** (how-to) | Objetivo | "Como faço X?" | Como executar a funcionalidade principal; como rodar os testes |
| **Referência** | Informação | "Quais são os detalhes?" | Comandos, parâmetros, endpoints, variáveis de ambiente |
| **Explicação** | Compreensão | "Por que é assim?" | Link para `docs/design.md` e decisões tomadas |

Um erro comum é misturar as formas: um tutorial cheio de explicações longas ou uma referência que tenta ensinar o passo a passo. O próprio Diátaxis observa que as formas vizinhas no mapa são as que mais se misturam.

Modelo de README para o laboratório:

```markdown
# Divisor de Contas

Divide uma conta entre pessoas, com gorjeta e itens individuais.

## Comece aqui (tutorial)
1. pip install -r requirements.txt
2. python -m divisor exemplo.json
3. Veja o resultado: quanto cada pessoa paga.

## Como fazer (guias)
- Dividir com gorjeta: python -m divisor conta.json --gorjeta 10
- Rodar os testes: pytest -q

## Referência
| Opção      | Descrição               | Padrão |
|------------|-------------------------|--------|
| --gorjeta  | Percentual de gorjeta   | 0      |

## Por que funciona assim (explicação)
Ver docs/design.md: arredondamento, alternativas consideradas.
```

## Commits com Conventional Commits

O padrão **Conventional Commits** define uma estrutura simples para mensagens de commit: um **tipo**, um **escopo** opcional entre parênteses, dois-pontos e uma descrição curta. Depois de uma linha em branco, podem vir um corpo e rodapés.

| Tipo | Uso | Efeito na versão |
|------|-----|------------------|
| `feat` | Nova funcionalidade | Versão secundária (MINOR) |
| `fix` | Correção de erro | Correção (PATCH) |
| `test`, `docs`, `refactor`, `chore` | Testes, documentação, refatoração, manutenção | Nenhum, salvo se houver quebra de compatibilidade |
| `feat!` ou rodapé `BREAKING CHANGE:` | Mudança incompatível | Versão principal (MAJOR) |

As vantagens são práticas: o changelog e a próxima versão podem ser gerados automaticamente, e qualquer pessoa entende a natureza de cada mudança só pelo histórico.

Combinado com o TDD, o histórico do laboratório fica legível como uma narrativa:

```
test(divisor): divide conta igualmente entre pessoas
feat(divisor): implementa divisão igualitária
test(divisor): aplica gorjeta antes de dividir
feat(divisor): adiciona opção --gorjeta
fix(divisor): arredonda centavos sem perder valor total
docs: adiciona README no formato Diátaxis
```

## Checklist de entrega

Antes de entregar, confiram:

* [ ] Todos os testes passam, e a saída do `pytest` está colada no `docs/revisao.md`.
* [ ] Cada critério de aceite da especificação tem pelo menos um teste correspondente.
* [ ] Nenhum teste foi afrouxado ou apagado para passar (conferir o `git diff` dos testes).
* [ ] Não há código fora do escopo da especificação.
* [ ] O README permite a uma pessoa de fora rodar a aplicação em menos de cinco minutos.
* [ ] Os commits seguem o padrão Conventional Commits.
* [ ] O relatório de revisão lista pelo menos três decisões em que vocês discordaram do agente ou corrigiram algo.
* [ ] A dupla consegue explicar qualquer trecho do código.

O último item resume a postura de *O Programador Pragmático*, de Hunt e Thomas: assumir a responsabilidade pelo próprio trabalho. Usar IA não muda quem responde pelo código entregue.

## Critérios de avaliação

| Critério | Peso | O que se observa | Habilidades da rubrica |
|----------|:----:|------------------|------------------------|
| Especificação, design e protótipo | 20% | Critérios de aceite verificáveis, fora do escopo, alternativa considerada e protótipo (ou exemplos de uso) cobrindo o fluxo principal e os estados de erro | Especificação de Produto (PRD); Design Técnico (Tech Design Document); Prototipação com IA; Desenvolvimento Orientado à Especificação (SDD) |
| Testes | 25% | Testes que falham quando o código está errado, casos de borda e evidência de execução | Testes Automatizados; Desenvolvimento Guiado por Testes (TDD) |
| Plano e código | 20% | Plano em tarefas pequenas e verificáveis; código que funciona, é simples e não tem engenharia desnecessária | Fluxo de Trabalho com Agentes de Código; Planejamento de Tarefas para Agentes; Execução e Revisão com Subagentes |
| Revisão crítica | 20% | Relatório com decisões reais de aceite, correção e rejeição | Revisão Crítica de Código Gerado por IA; Configuração de Contexto e Regras do Agente |
| Documentação e histórico | 15% | README nas quatro formas e commits padronizados | Documentação e Versionamento da Entrega |

### Autoavaliação

Ao final da aula, cada pessoa responde individualmente:

1. Em qual critério você se sente mais seguro, e que evidência do repositório mostra isso?
2. Em qual critério você ainda precisa praticar?
3. Em que decisão você discordou do agente, e o que faria diferente hoje?

## Exemplo de relatório de revisão

```markdown
# Revisão — Divisor de Contas

## Rejeitado
- O agente criou suporte a múltiplas moedas. Fora do escopo; removido.

## Corrigido
- Arredondamento perdia 1 centavo em divisões por 3. Teste criado
  (fix: arredonda centavos sem perder valor total).
- Teste de gorjeta usava o valor calculado pela função como esperado.
  Reescrito com valor calculado à mão.

## Aceito com ressalva
- Nomes de variáveis em inglês; mantidos por consistência com a
  biblioteca usada.

## Evidência
$ pytest -q
12 passed in 0.08s
```

## Conclusão

O laboratório fecha o ciclo do módulo: **especificar** o que construir, **prototipar** para ver antes de codificar, **planejar** em tarefas pequenas, **implementar** com testes primeiro, **revisar** com olhar crítico e **documentar** para quem vem depois. O agente de código acelera cada uma dessas etapas, mas o critério de qualidade e a decisão final continuam sendo de quem desenvolve.

## Referências

* PROCIDA, D. Diátaxis. Disponível em: https://diataxis.fr/.
* CONVENTIONAL COMMITS. Conventional Commits 1.0.0. Disponível em: https://www.conventionalcommits.org/en/v1.0.0/.
* HUNT, A.; THOMAS, D. The Pragmatic Programmer. 20th anniversary ed. Addison-Wesley, 2019.
* ANTHROPIC. Best practices for Claude Code. Disponível em: https://code.claude.com/docs/en/best-practices.
* GOOGLE. What to look for in a code review. Disponível em: https://google.github.io/eng-practices/review/reviewer/looking-for.html.
