# Prompt: gerar o plano de execução de cada pessoa

Para usar: copie o bloco abaixo, troque `{{PESSOA}}` por `Huann` ou `Bruna` e cole na IA. Anexe estes quatro arquivos, ou deixe a IA ler direto do repositório:

- `bruna-e-huann/docs/constitution.md`
- `bruna-e-huann/docs/spec.md`
- `bruna-e-huann/docs/plan.md`
- `bruna-e-huann/docs/tasks.md`

Cada pessoa gera o próprio arquivo:

| Pessoa | Arquivo gerado |
| :--- | :--- |
| Huann | `bruna-e-huann/docs/tarefas-huann.md` |
| Bruna | `bruna-e-huann/docs/tarefas-bruna.md` |

---

````text
Você vai gerar o plano de execução atômico de {{PESSOA}} para a funcionalidade
"Prints das telas do Assistente de regras".

## Fontes (leia todas antes de escrever)

1. bruna-e-huann/docs/constitution.md: regras que prevalecem sobre tudo.
2. bruna-e-huann/docs/spec.md: histórias, critérios de aceite (CA) e a lista de prints.
3. bruna-e-huann/docs/plan.md: trilhas, mapa de arquivos e donos, passos C1–C12 e D1–D8.
4. bruna-e-huann/docs/tasks.md: tarefas detalhadas das duas trilhas.

## Escopo

- Use só as tarefas da trilha de {{PESSOA}}:
  - Huann: trilha Capturas, tarefas C1 a C12.
  - Bruna: trilha Documentação, tarefas D1 a D8, na ordem D1, D2, D3, D4, D5, D7, D8, D6.
- Inclua a tarefa I1 (integração e revisão cruzada) como última fase, só com a
  parte de {{PESSOA}}.
- Não crie tarefas novas e não mude escopo, nomes de arquivo, nomes de função,
  CA ou mensagens de commit definidos em tarefas.md. Você pode quebrar uma tarefa
  em duas se ela não couber numa revisão de 5 minutos; nesse caso, use sufixo
  (ex.: C3a, C3b) e mantenha a referência à tarefa original.
- Só liste arquivos que o mapa de donos do plano.md atribui a {{PESSOA}}. Se uma
  tarefa exigir arquivo da outra pessoa, não o inclua: anote "Depende de
  <pessoa>: <arquivo>" na tarefa.
- Não altere bruna-e-huann/docs/tarefas.md nem nenhum outro arquivo. Sua única
  saída é o arquivo novo.

## Formato de saída

Escreva em português do Brasil, em Markdown, seguindo exatamente esta estrutura:

```
# Plano de Execução Atômico (Tasks): Prints das telas do Assistente — {{PESSOA}}

**Baseado em:** `spec.md`, `plan.md` e `tasks.md`
**Responsável:** {{PESSOA}}
**Protocolo obrigatório:** TDD estrito (`Red -> Green -> Diff -> Commit`). Não avançar para a próxima tarefa enquanto a suíte atual não estiver verde e o `git diff` auditado.

---

### Fase N: <nome da fase>

- [ ] **<ID> — <título curto no imperativo>**
  - **CA:** <CA da spec atendidos>
  - **Arquivos:** <só arquivos de {{PESSOA}}, com caminho completo a partir de bruna-e-huann/>
  - **Ação:** <o que escrever no teste, com entradas e saídas concretas>
  - **Critério Red:** <comando que roda o teste e a falha esperada, que precisa vir do que ainda não existe e não de um erro de digitação>
  - **Critério Green:** <a menor implementação que faz o teste passar>
  - **Diff:** <arquivos que podem aparecer em `git status -s`; nenhum outro>
  - **Verificação:** <comando exato>
  - **Commit:** `<mensagem de tarefas.md>`
  - **Depende de:** <tarefa ou pessoa, se houver; senão omita>
```

## Regras de conteúdo

- Agrupe as tarefas em fases (ex.: para Huann: "Funções puras", "Navegador",
  "Estados", "Geração final"; para Bruna: "Passo a passo local", "Índice e
  links", "Teste de clique", "Conferência dos prints").
- Comandos de teste com node:test, rodados da pasta bruna-e-huann/:
  - Huann: `node --test docs/prototipo/script/capturas/test/`
  - Bruna: `node --test "docs/test/*.test.js"`
  - Depois do C5: `npm run test:prototipo` (na pasta auditTrace/)
- Tarefas manuais (sem teste automatizado) usam "Critério Red: manual —
  <o que está faltando antes>" e "Critério Green: <o que fica registrado>".
- Dados de exemplo só fictícios (INV-10). Nenhuma chave, token ou segredo.
- Nomes de arquivo e funções novos em camelCase (constituição, Artigo 4.1).
- A última tarefa é a I1, com "Verificação final" listando os comandos de
  integração do plano.md e a revisão cruzada que cabe a {{PESSOA}}.
- Se alguma informação faltar nas fontes, não invente: escreva
  "[PERGUNTA: ...]" no ponto exato e liste todas as perguntas no fim do arquivo.

## Antes de entregar, confira

- Todas as tarefas da trilha de {{PESSOA}} em tarefas.md aparecem, na ordem.
- Toda tarefa tem CA, Arquivos, Ação, Critério Red, Critério Green, Diff,
  Verificação e Commit.
- Nenhum arquivo da outra pessoa aparece em "Arquivos" ou "Diff".
- tarefas.md não foi alterado.

Salve o resultado em bruna-e-huann/docs/tarefas-{{pessoa em minúsculas}}.md.
````
