# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Alessandra e Isadora · **Projeto:** ProcureRisk / Cotação Certa · **Revisão:** 14/12/2026 · **Atualização:** 15/12/2026

> **Correção da revisão de 12/12.** Lá registramos "nenhuma entrega", porque o branch `aluno/alessandra-e-isadora` do repositório da disciplina estava vazio. A entrega existe, mas foi feita em um repositório próprio: `github.com/vaz-123ale/ProcureRisk` (PRD e design em 09/12, protótipo em 10/12). Esta revisão usa esse repositório. Com o acordo do professor, a dupla entrega no ProcureRisk em vez do repositório da disciplina.

## O que foi feito

**Aula 03 (PRD e design)**
- O PRD é um dos mais rigorosos da turma. Tem 12 RF, 7 RNF e 8 regras de negócio com fórmulas (`D = P × Q + F`, `E = D + p × L`), e os limites da alçada estão testados nas bordas (5.000,00 / 5.000,01, 20.000,00 / 20.000,01).
- Os 21 critérios de aceite têm números concretos (CA12: E(A) = 16.000, E(B) = 13.000). Assim, cada critério já é um teste pronto.
- O design doc separa bem a IA, que só extrai, do motor determinístico, que calcula, ordena e indica a alçada. Ele trata o texto do e-mail como dado não confiável e tem tabelas de trade-offs e de rastreabilidade entre critérios e grupos de teste.

**Aula 04 (protótipo)**
- O protótipo no Claude Design segue o mapeamento do guia ponto por ponto:
  - **histórias → fluxo:** Requisição → Extração → Comparação → Risco → Relatório;
  - **critérios → estados:** vazio (CA09), erro da IA com entrada manual (CA18) e resultado provisório (CA20), além de validações testáveis (CA08, CA12, CA13, CA14);
  - **pergunta em aberto → alternativas:** "como mostrar custo direto vs. custo esperado?", com `AltA` (rankings lado a lado) e `AltB` (recomendação em destaque) em pranchetas separadas;
  - **nota de decisão** no canvas ("DECISÃO 10/12/2026: adotamos a A; a B fica como resumo para o aprovador; a alçada usa sempre D");
  - **fora do escopo → restrição:** uma nota lista o que não foi desenhado, e o protótipo respeita a lista.
- O prompt usado está no README e segue o modelo da aula. O `canvas.json` e as pranchetas foram exportados para `docs/prototipo/claude-design/`.
- Os detalhes de interface refletem as regras do PRD: "Ausência não é frete zero", "Campos vazios ficam pendentes, nunca viram zero" e "Indicação de papel. Nada é aprovado automaticamente".

**Além da aula**
- CLI em Python (`python -m cotacao`). Rodei o exemplo do PRD e ela reproduz exatamente o `exemplos.md`: ranking-base A, B; ranking econômico B, A; diferença de R$ 3.000,00; alçada Gerente.
- **pytest: 133 passando, 1 falhando, 1 ignorado** (detalhes abaixo).
- Plataforma web, leitura de PDF, Gmail só leitura, servidor MCP e estudo de caso com 30 e-mails e gabarito. Os dados são fictícios, com domínio `.example`, e nenhum segredo está versionado (`.env`, `token.json` e `credentials.json` estão no `.gitignore`).

## O que falta

1. **Estado de carregamento.** Não há tela para "Extraindo propostas…". É justamente onde o usuário espera: o design prevê até 30 s de timeout na IA.
2. **O PRD não foi realimentado pelo protótipo** e ficou para trás em relação ao código:
   - continua v2.0 de 09/12, sem apontar para o protótipo nem registrar a decisão D06;
   - as perguntas em aberto ainda incluem "exigência de protótipo visual na Aula 04" e "nomes e responsáveis da dupla", que já foram resolvidas;
   - o **fora do escopo diz "interface web funcional" e "PDFs/imagens"**, mas o repositório entrega as duas coisas, além do Gmail. O protótipo respeitou o escopo; o produto, não. Atualizem o PRD (v2.1) movendo esses itens para o escopo, com critérios de aceite próprios, ou deixem claro que são extras fora da especificação;
   - o `design.md` ainda diz "Não há código implementado nem testes executados", e o `exemplos.md` diz "não execução de software".
3. **Teste de clique.** Não há registro de onde outra pessoa travou ao usar o protótipo. Uma nota com 3 ou 4 observações basta.
4. **Prancheta vazia** (`Artboard-7py2`, na "Page 2"): apaguem.

## Pontos de código (para a Aula 05)

- **Teste falhando:** `tests/test_ia.py::test_cliente_claude_usa_fallback_e_trata_recusa`. O `ClienteClaude.__init__` (`cotacao/ia.py`) importa `anthropic` mesmo quando o teste injeta um `sdk` falso. Então o teste com dublê só passa se o pacote opcional estiver instalado. O dublê serve justamente para não depender dele: importem o pacote apenas quando `sdk is None`, ou façam o teste chamar `pytest.importorskip("anthropic")`.
- **O número de testes não bate no README.** Ele diz "135 testes" em um lugar e "123 no pytest" em outro. Hoje são 135 coletados: 133 passam, 1 falha e 1 é ignorado.
- **O TDD não aparece no histórico.** O plano do design dizia "testes primeiro", mas código e testes chegaram juntos em commits grandes (por exemplo, "Adiciona CLI em Python e IA/agentes (P1-P7)"). Na próxima etapa, façam commits menores, `test(...)` → `feat(...)`, um critério de aceite por vez.
- **As regras existem duas vezes**, em `regras.js` e em `cotacao/`. Isso põe em risco o RNF01 (mesma entrada, mesmo resultado). Usem os mesmos casos de `exemplos/` e `gabarito.json` nos testes das duas implementações para garantir que elas não divergem.
- **Visibilidade:** o README diz "repositório privado… não divulgar", mas o repositório está **público** (clonei sem autenticação). Se a intenção é que seja privado, mudem nas configurações do GitHub.
- **Participação:** quase todos os commits são da Alessandra (18 de 22). Se a Isadora trabalhou em outra máquina ou em pareamento, registrem isso (por exemplo, com `Co-authored-by:` nos commits). Na apresentação, as duas precisam conseguir explicar o código.

## Recomendações didáticas

- **Carregamento:** `Inclua o estado de carregamento ao extrair as propostas (com contador "2 de 3 lidas") e mostre o que acontece se passar de 30 s.`
- **Realimentar o PRD:** criem uma seção "Interação e design" apontando para `docs/prototipo/claude-design/` e registrando D06, e fechem as perguntas em aberto já resolvidas.
- **Escopo:** antes de construir mais (Gmail, MCP, P1–P7), voltem ao PRD. A disciplina é *especificar* e construir: o que foi construído precisa estar especificado.

## Resumo

É uma das entregas mais completas e mais fiéis ao guia da Aula 04. O protótipo tem fluxo completo, três estados ligados a critérios, alternativas A/B com nota de decisão e fora do escopo explícito, e o PRD e o design têm nível profissional. Faltam: desenhar o estado de carregamento, registrar o teste de clique e, principalmente, atualizar o PRD, que hoje declara fora do escopo coisas que o código já faz.

## Atualização: 15/12/2026

Revisão do repositório ProcureRisk, até o commit `350c304` (15/12).

**Não atendido**
- O estado de carregamento ao extrair as propostas não foi desenhado.
- O PRD continua na v2.0 (09/12):
  - não aponta para o protótipo e não registra a D06;
  - as perguntas em aberto já resolvidas continuam lá;
  - o fora do escopo ainda lista "interface web funcional" e "PDFs/imagens", que o produto entrega.
- Não há registro do teste de clique.
- O teste `test_cliente_claude_usa_fallback_e_trata_recusa` continua dependendo do pacote `anthropic`: o `ClienteClaude.__init__` ainda importa o pacote mesmo quando recebe um `sdk` falso.

**Atendido**
- O repositório agora é privado, como o README dizia.

**Ponto de atenção**
- Depois do feedback vieram 17 commits, todos da Alessandra e todos de funcionalidades novas: tema, assistente com IA local, Gmail, propostas em PDF e CSV e deploy na Vercel. A distância entre o que está especificado e o que está construído aumentou.
- **Antes de qualquer funcionalidade nova:** (1) publiquem o PRD v2.1 com o escopo real; (2) registrem a participação da Isadora.

**Resumo da atualização:** nenhum item do feedback foi atendido. O produto cresceu, mas a especificação ficou parada.
