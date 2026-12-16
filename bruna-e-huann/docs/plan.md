# Plano técnico: prints das telas do Assistente de regras

| Campo | Valor |
| :--- | :--- |
| Data | 16/12/2026 |
| Autores | Bruna e Huann |
| Implementa | [spec.md](./spec.md) |
| Constituição | [v1.0.0](./constitution.md) |
| Substitui | O plano de 15/12/2026 |

Este plano trata do **como**. Os critérios são citados pelo identificador da spec (ex.: CA1.2).

## Direção técnica

| Tema | Decisão |
| :--- | :--- |
| Divisão do trabalho | Duas trilhas por área de arquivos: **Capturas** (Huann) e **Documentação** (Bruna). Nenhum arquivo tem dois donos. |
| Geração dos prints | Script com Playwright e Chromium headless, que refaz os 13 PNGs com um comando |
| Estados difíceis | Respostas da API simuladas com `page.route()` e relógio controlado com `page.clock`; o código do app não muda |
| Formato | PNG de 1440 × 900, o tamanho das pranchetas |
| Testes | `node:test` e `node:assert` (Artigo 3.1); os testes de cada trilha ficam na pasta da trilha |
| Contrato entre as trilhas | A tabela "Lista de prints" da spec. Os testes das duas trilhas leem essa tabela, então nenhuma pessoa espera pela outra. |
| Correção da "regra 5" | Fora deste plano; só é registrada |

## Mapa de arquivos e donos

```text
bruna-e-huann/
├── auditTrace/
│   ├── package.json                         Huann  (scripts capture:agent e test:prototipo)
│   ├── package-lock.json                    Huann
│   ├── README.md                            Bruna  (links do Assistente)
│   └── src/frontend/package.json            Huann  (devDependency playwright)
└── docs/
    ├── spec.md                              Bruna  (passo a passo e lista de prints)
    ├── test/                                Bruna  (testes da documentação)
    │   ├── specRunGuide.test.js
    │   ├── screensIndex.test.js
    │   ├── interfaceLinks.test.js
    │   ├── clickTest.test.js
    │   └── readmeLinks.test.js
    └── prototipo/
        ├── especificacao-interface-agent.md Bruna  (links, diferenças, teste de clique)
        └── script/capturas/                 Huann  (exceto telas/README.md)
            ├── captureAgentScreens.mjs      ponto de entrada
            ├── lib/
            │   ├── screens.mjs              lista esperada, tamanho do PNG, checagem da saída
            │   ├── specContract.mjs         lê a tabela "Lista de prints" da spec
            │   ├── responseShape.mjs        valida respostas simuladas contra contracts.js
            │   ├── mockApi.mjs              simulação das rotas da API
            │   └── session.mjs              navegador, viewport, identidade e animações
            ├── states/                      um módulo por grupo de estados
            ├── fixtures/                    respostas simuladas (JSON)
            ├── test/                        testes da trilha Capturas
            └── telas/
                ├── *.png                    Huann
                └── README.md                Bruna  (índice)
```

A única exceção dentro da pasta de Huann é o `telas/README.md`, que é da Bruna. Como cada arquivo tem um só dono, não há conflito de merge.

**Arquivo compartilhado só para leitura:** `src/frontend/src/features/agent/contracts.js`, que as duas trilhas leem e nenhuma altera.

## Trilha Capturas (Huann)

Atende H1 e H2 da spec.

### Como o script roda fora do workspace

O script fica em `docs/`, fora do `auditTrace/`, e por isso não enxerga o `node_modules` do frontend. A solução:

- `npm run capture:agent`, na raiz `auditTrace/`, executa `node ../docs/prototipo/script/capturas/captureAgentScreens.mjs`;
- o script carrega o Playwright com `createRequire` ancorado em `auditTrace/src/frontend/package.json`;
- os módulos de `lib/` que não usam navegador não importam o Playwright, e por isso os testes deles rodam sem o Chromium instalado.

### Passos

| # | Passo | Arquivos | Teste que falha antes | CA |
| :--- | :--- | :--- | :--- | :--- |
| C1 | Ler a lista de prints da spec | `lib/specContract.mjs`, `test/specContract.test.js` | `readScreenList(specPath)` devolve os 13 nomes na ordem da tabela; falha porque o módulo não existe | CA1.1 |
| C2 | Nome, tamanho e checagem da saída | `lib/screens.mjs`, `test/screens.test.js` | `readPngSize(buffer)` devolve `{ width, height }`; `assertOutput(dir, list)` lança erro com "faltando: 09-limite-30.png" numa pasta com 12 PNGs | CA1.1, CA1.2 |
| C3 | Respostas simuladas | `fixtures/*.json`, `lib/responseShape.mjs`, `test/fixtures.test.js` | Cada fixture passa por `isAgentResponse()`, escrito a partir do JSDoc de `contracts.js`; falha porque não há fixtures | CA2.2 |
| C4 | Simulação da API | `lib/mockApi.mjs`, `test/mockApi.test.js` | `resolveMockResponse(cenário, requisição)` devolve a fixture certa, `{ status: 500 }`, `{ hold: true }` ou `{ status: 404 }` | CA1.4 |
| C5 | Dependência e comando | `src/frontend/package.json`, `auditTrace/package.json`, `package-lock.json`, `captureAgentScreens.mjs` | `npm run capture:agent` dá "Missing script" | — |
| C6 | Sessão do navegador | `lib/session.mjs`, `test/session.test.js` | `contextOptions()` devolve viewport 1440 × 900, `deviceScaleFactor: 1`, locale `pt-BR`, fuso `America/Sao_Paulo` e `reducedMotion: 'reduce'` | CA1.1, CA1.3 |
| C7 | Estados 1 a 4 | `states/mainFlow.mjs` | `npm run capture:agent -- --only 01,02,03,04` dá "estado desconhecido" | CA2.1 |
| C8 | Estados 5 e 6 | `states/failures.mjs` | `--only 05,06` dá "estado desconhecido" | CA1.4, CA2.1 |
| C9 | Estados 7 e 10 | `states/outOfScope.mjs` | `--only 07,10` dá "estado desconhecido" | CA2.1 |
| C10 | Estados 8, 9 e 11 | `states/limits.mjs` | `--only 08,09,11` dá "estado desconhecido" | CA1.4, CA2.1 |
| C11 | Alternativa B e PNG da A | `states/citation.mjs`, `telas/A-fonte-rodape.png` | `--only B` dá "estado desconhecido"; `assertOutput` acusa a falta do PNG da A | CA1.5 |
| C12 | Gerar e versionar | `telas/*.png` | `npm run capture:agent -- --check-only` falha porque a pasta está vazia | CA1.1 a CA1.3 |

### Como cada estado é produzido

| # | Arquivo | Como |
| :--- | :--- | :--- |
| 1 | `01-vazio.png` | Abrir `/agent` com o health respondendo ok |
| 2 | `02-carregando.png` | Pergunta sobre a R01 com a resposta segurada; captura quando o skeleton aparece |
| 3 | `03-resposta-r01.png` | Libera a resposta da R01 (fonte aberta, `remaining: 29`) |
| 4 | `04-acompanhamento.png` | Segunda pergunta com a fixture de acompanhamento (`remaining: 28`) |
| 5 | `05-erro.png` | O `POST /api/agent/messages` devolve `500` |
| 6 | `06-timeout.png` | O `POST` nunca responde; `page.clock` avança além do timeout do cliente |
| 7 | `07-fora-da-base.png` | Recusa fora do tema, seguida da recusa de dado operacional com link para Compras |
| 8 | `08-limite-500.png` | Campo preenchido com 500 caracteres e tentativa de digitar mais |
| 9 | `09-limite-30.png` | Três conversas pré-carregadas no `sessionStorage` e a última resposta com `remaining: 0` |
| 10 | `10-parcial-e-norma-ausente.png` | Pergunta sobre o A.8.24 (`coverage: none`) e pergunta parcial sobre a R02 (`coverage: partial`) |
| 11 | `11-cold-start.png` | O `GET /api/health` fica segurado; captura "Preparando o assistente" |
| A | `A-fonte-rodape.png` | Exportado à mão do Claude Design (não implementado) |
| B | `B-trecho-expansivel.png` | Conversa sobre a R02 com duas fontes, a primeira aberta |

Antes de cada print, o script espera um texto ou `role` visível do estado e `document.fonts.ready`. A captura é só da área visível (1440 × 900).

## Trilha Documentação (Bruna)

Atende H3, H4 e H5 da spec. Os testes ficam em `docs/test/` e rodam com `node --test "docs/test/*.test.js"`, da pasta `bruna-e-huann/`. No Node 24.21.0 usado para validar esta entrega, passar o diretório `docs/test/` diretamente não descobre os arquivos; por isso o glob explícito é o comando verificado.

| # | Passo | Arquivos | Teste que falha antes | CA |
| :--- | :--- | :--- | :--- | :--- |
| D1 | Conferir o passo a passo local | `docs/spec.md`, `docs/test/specRunGuide.test.js` | Confere se cada `npm run`, porta (3000 e 5173), rota (`/acesso`, `/agent`) e versão do Node citados na spec existem no projeto. Na primeira escrita, um ponto da spec deve divergir; a correção é no texto. | CA5.3 |
| D2 | Problemas comuns reais | `docs/spec.md`, `docs/test/specRunGuide.test.js` | Um caso novo exige que cada sintoma da tabela tenha uma causa verificável no projeto | CA5.4 |
| D3 | Rodar num clone limpo | `docs/spec.md` | Manual: seguir os passos 1 a 7 e cronometrar; anotar o tempo e a data na spec | CA5.1, CA5.2 |
| D4 | Índice dos prints | `telas/README.md`, `docs/test/screensIndex.test.js` | Exige um link por nome da lista de prints da spec, na ordem, e um link para a especificação de interface; falha porque o README não existe | CA3.1 |
| D5 | Links nas pranchetas | `especificacao-interface-agent.md`, `docs/test/interfaceLinks.test.js` | Exige os 13 links `script/capturas/telas/<arquivo>.png`, um link para o índice e o texto "referência secundária" junto ao link do claude.ai | CA3.2, CA3.4 |
| D6 | Diferenças da tela real | `especificacao-interface-agent.md` | Manual: depois do C12, comparar cada print e preencher a coluna de diferenças (ou declarar que não há) | CA3.3 |
| D7 | Teste de clique | `especificacao-interface-agent.md`, `docs/test/clickTest.test.js` | Exige o título `## Teste de clique` e os termos "regra 5", "R04", "CA3.4" e "Pendente" | CA4.1 a CA4.4 |
| D8 | README do AuditTrace | `auditTrace/README.md`, `docs/test/readmeLinks.test.js` | Exige links para o índice dos prints e para `docs/spec.md#como-rodar-localmente` | CA3.5 |

Os testes D4 e D5 leem a lista de prints direto da tabela da spec, com uma função própria em `docs/test/`. Eles **não** importam o `specContract.mjs` da trilha Capturas, para que nenhuma trilha dependa de código da outra.

## Ordem e sincronização

```text
Huann  C1 → C2 → C3 → C4 → C5 → C6 → C7…C11 → C12 ─┐
                                                   ├─→ Integração
Bruna  D1 → D2 → D3 → D4 → D5 → D7 → D8 ──→ D6 ────┘
```

- As duas trilhas começam juntas. Até o C12, a Bruna escreve links para PNGs que ainda não existem; os testes dela conferem o texto dos links, não os arquivos.
- **Único ponto de espera:** o D6 (comparar prints com pranchetas) começa depois do C12.
- **Mudança na lista de prints:** quem mudar avisa a outra pessoa e altera a tabela da spec no mesmo commit, e os testes das duas trilhas acusam a diferença.
- Commits pequenos, um por passo, com Conventional Commits em português e o passo citado (por exemplo, `feat(capturas): simula a API do agente (C4)`).
- Push direto no branch `aluno/bruna-e-huann`, sem PR para a `main` (Artigo 6.3). Antes de cada push: `git pull --rebase`.

## Integração

1. `npm run capture:agent -- --check-only` passa.
2. `npm run test:prototipo`, criado no C5, roda `node --test` nas pastas `docs/prototipo/script/capturas/test/` e `docs/test/`, e tudo passa.
3. `npm run lint` e `npm run format:check` passam (Artigo 4.4, item 8). Se o ESLint não alcançar `docs/`, isso fica registrado como pendência.
4. **Revisão cruzada:** Huann confere os CA da Bruna, e Bruna confere os CA do Huann, usando a tabela de rastreabilidade da spec.
5. Depois do push, abrir no GitHub o índice e a especificação de interface e conferir se todas as imagens carregam.

## Riscos

| Risco | Mitigação |
| :--- | :--- |
| O script em `docs/` não encontra o Playwright | `createRequire` ancorado no `package.json` do frontend (ver "Como o script roda fora do workspace") |
| O `contracts.js` só tem JSDoc, sem validador | O `responseShape.mjs` implementa a validação a partir do JSDoc, e o teste C3 cobre um campo inválido |
| Seletores quebram quando a tela muda | Usar textos e `role` visíveis, não classes CSS |
| `page.clock` não dispara o timeout do `apiClient` | Segurar a rota e devolver um erro de timeout simulado; registrar no commit do C8 |
| Fontes carregam depois do print | Esperar `document.fonts.ready` |
| As duas pessoas editam o mesmo arquivo por engano | O mapa de donos acima; quem precisar mexer em arquivo da outra pessoa pede antes |
| A tabela da spec e o código divergem | Os testes C1, D4 e D5 leem a tabela e falham na hora |
