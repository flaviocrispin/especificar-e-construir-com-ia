# Plano de Execução Atômico (Tasks): Visão de Prazos por Urgência

**Baseado em:** `plano.md`
**Protocolo Obrigatório:** TDD Estrito (`Red -> Green -> Diff -> Commit`). Não avançar para a próxima tarefa enquanto a suíte atual não estiver verde e o `git diff` auditado.

**Convenções:**
- Todos os caminhos são relativos a `mariaclara-e-celso/projeto-final/`, e os comandos rodam a partir dela.
- Em todos os testes, `AGORA = datetime(2026, 12, 8, 10, 0, tzinfo=FUSO)`, salvo quando indicado.
- Nomes de teste citam o critério de aceite da spec (`test_ca02_...`).
- Uma tarefa = um commit, em português, no branch `aluno/mariaclara-e-celso`. Nunca na `main`.

---

### Fase 1: Preparação e Modelo

- [x] **T01 — Criar estrutura inicial, `Entrega` e `FUSO`**
  - **Arquivos:** `pyproject.toml`, `prazos/__init__.py`, `prazos/modelo.py`, `prazos/datas.py`, `tests/test_modelo.py`
  - **Ação:** Escrever testes verificando que: `FUSO.utcoffset(None) == timedelta(hours=-3)`; `Entrega` aceita os campos `id`, `title`, `dueAt`, `courseName`; `type`, `url` e `done` têm padrão `None`, `None` e `False`; alterar um campo de `Entrega` lança `dataclasses.FrozenInstanceError`.
  - **Critério Red:** Rodar `python -m pytest tests/test_modelo.py -v` e confirmar falha esperada (`ModuleNotFoundError: prazos`) antes da implementação.
  - **Critério Green:** Criar `pyproject.toml` com `[tool.pytest.ini_options] pythonpath = ["."]`, o pacote vazio, `FUSO = timezone(timedelta(hours=-3))` e a dataclass `Entrega(frozen=True)`. Nada além disso.
  - **Verificação:** `python -m pytest tests/test_modelo.py -v`
  - **Commit:** `Cria modelo Entrega e fuso UTC-3 com testes`

- [x] **T02 — Implementar `chave_texto` (normalização para ordenação)**
  - **Arquivos:** `tests/test_modelo.py`, `prazos/modelo.py`
  - **Ação:** Adicionar casos parametrizados: `"Cálculo II" -> "calculo ii"`, `"  Física I " -> "fisica i"`, `"CÁLCULO II" -> "calculo ii"`, `"Análise e Projeto de Algoritmos" -> "analise e projeto de algoritmos"`, `"" -> ""`.
  - **Critério Red:** Confirmar falha (`ImportError` de `chave_texto`).
  - **Critério Green:** Implementar com `unicodedata.normalize("NFKD", ...)`, remoção dos caracteres de categoria `Mn`, `.casefold()` e `.strip()`.
  - **Verificação:** `python -m pytest tests/test_modelo.py -v`
  - **Commit:** `Adiciona chave_texto para comparar matérias sem acento`

---

### Fase 2: Contrato de `agrupar`

- [x] **T03 — Esqueleto de `agrupar`: guarda de entrada, lista vazia e fuso**
  - **Arquivos:** `tests/test_agrupamento.py`, `prazos/agrupamento.py`
  - **Ação:** Escrever testes verificando que: `agrupar([], AGORA)` devolve `Visao` com `atrasadas == []`, `hoje == []`, `proximos == []` e `resumo == "0 atrasadas, 0 para hoje"`; `agrupar([], datetime(2026, 12, 8, 10, 0))` (sem fuso) lança `ValueError` com a mensagem `"agora precisa ter fuso horário"`; criar também a função auxiliar `entrega(...)` do `plano.md`.
  - **Critério Red:** Confirmar falha (`ImportError` de `agrupar`) antes da implementação.
  - **Critério Green:** Implementar apenas `Visao`, a assinatura de `agrupar`, a guarda de fuso e o retorno de grupos vazios com o resumo fixo.
  - **Verificação:** `python -m pytest tests/test_agrupamento.py -v`
  - **Commit:** `Cria agrupar com validação do agora e visão vazia`

---

### Fase 3: Implementação Incremental dos Grupos

- [x] **T04 — Implementar grupo Atrasadas (US-01: CA2, CA4, CA37)**
  - **Arquivos:** `tests/test_agrupamento.py`, `prazos/agrupamento.py`
  - **Ação:** Adicionar casos parametrizados em que a entrega **pendente** cai em `visao.atrasadas`: 07/12 sem horário (CA2), 08/12 às 09:00 (CA4), 08/12 às 09:40 (CA37), 05/12 sem horário (sem limite inferior) e 08/12 às 09:59. Verificar também que as outras duas listas ficam vazias.
  - **Critério Red:** Confirmar falha (a lista `atrasadas` vem vazia).
  - **Critério Green:** Classificar como atrasada toda pendente com `dueAt < agora` (passos 2 a 4 do algoritmo do `plano.md`, só a primeira regra).
  - **Verificação:** `python -m pytest tests/test_agrupamento.py -v`
  - **Commit:** `Agrupa entregas atrasadas`

- [x] **T05 — Implementar grupo Hoje (US-02: CA3, CA5)**
  - **Arquivos:** `tests/test_agrupamento.py`, `prazos/agrupamento.py`
  - **Ação:** Adicionar casos parametrizados para `visao.hoje`: 08/12 sem horário (CA3), 08/12 às 18:00 (CA5), 08/12 às 10:00 (prazo **igual** ao agora, borda) e 08/12 às 10:01. Adicionar o caso de fuso: `agora = datetime(2026, 12, 8, 13, 0, tzinfo=timezone.utc)` (equivale a 10:00 da Bahia) produz o mesmo resultado que `AGORA`.
  - **Critério Red:** Confirmar falha (`hoje` vem vazia e o caso do prazo igual ao agora não bate).
  - **Critério Green:** Converter `agora` com `.astimezone(FUSO)` e classificar como hoje a pendente com `dueAt >= agora` e `dueAt.date() == agora.date()`.
  - **Verificação:** `python -m pytest tests/test_agrupamento.py -v`
  - **Commit:** `Agrupa entregas que vencem hoje`

- [x] **T06 — Implementar grupo Próximos 7 dias e exclusão do que passa da janela (US-03: CA6, CA7, CA9, CA10)**
  - **Arquivos:** `tests/test_agrupamento.py`, `prazos/agrupamento.py`
  - **Ação:** Adicionar casos parametrizados:
    - `proximos`: 09/12 (+1, CA6), 15/12 (+7, CA6), 12/12.
    - Fora de todos os grupos: 16/12 (+8, CA7) e 31/12.
    - Virada de ano (CA9): `agora = 30/12/2026 10:00`, entrega em 03/01/2027 -> `proximos`.
    - Fevereiro (CA10): `agora = 26/02/2026 10:00`, entrega em 01/03/2026 -> `proximos`.
  - **Critério Red:** Confirmar falha (`proximos` vem vazia).
  - **Critério Green:** Classificar como próxima a pendente com `hoje < dueAt.date() <= hoje + timedelta(days=7)` e descartar o que passa disso.
  - **Verificação:** `python -m pytest tests/test_agrupamento.py -v`
  - **Commit:** `Agrupa próximos 7 dias e descarta entregas fora da janela`

- [x] **T07 — Excluir concluídas e ordenar dentro dos grupos (CA27 parcial, CA8, CA28)**
  - **Arquivos:** `tests/test_agrupamento.py`, `prazos/agrupamento.py`
  - **Ação:** Adicionar testes:
    - Entregas `done=True` não aparecem em nenhum grupo, mesmo atrasadas, de hoje ou dos próximos dias (CA27, parte da lista).
    - Entregas em 12/12, 09/12 e 10/12 saem em `proximos` na ordem 09/12, 10/12, 12/12 (CA8).
    - Duas entregas em 12/12 às 23:59, Física I e Cálculo II, saem com Cálculo II primeiro (CA28).
    - Desempate sem acento e sem diferença de caixa: matéria `"álgebra"` vem antes de `"Cálculo II"` no mesmo instante.
  - **Critério Red:** Confirmar falha (concluídas aparecem e a ordem é a de entrada).
  - **Critério Green:** Filtrar `done` antes de classificar e ordenar cada grupo com `key=lambda e: (e.dueAt, chave_texto(e.courseName))`.
  - **Verificação:** `python -m pytest tests/test_agrupamento.py -v`
  - **Commit:** `Ordena entregas por prazo e matéria e ignora concluídas`

---

### Fase 4: Resumo e Tempo Relativo

- [x] **T08 — Implementar o resumo (CA11 e CA27)**
  - **Arquivos:** `tests/test_agrupamento.py`, `prazos/agrupamento.py`
  - **Ação:** Adicionar casos parametrizados `(qtd_atrasadas, qtd_hoje) -> resumo`: `(2, 1) -> "2 atrasadas, 1 para hoje"` (CA11, com 3 entregas extras nos próximos dias que **não** entram na conta), `(1, 0) -> "1 atrasada, 0 para hoje"` (CA27, com a #1 concluída e a #2 pendente), `(0, 0) -> "0 atrasadas, 0 para hoje"`, `(0, 3) -> "0 atrasadas, 3 para hoje"`, `(1, 1) -> "1 atrasada, 1 para hoje"`.
  - **Critério Red:** Confirmar falha (o resumo ainda é o texto fixo da T03).
  - **Critério Green:** Montar o resumo com `len(atrasadas)` e `len(hoje)`, usando `"atrasada"` no singular só para 1.
  - **Verificação:** `python -m pytest tests/test_agrupamento.py -v`
  - **Commit:** `Gera resumo de atrasadas e entregas de hoje`

- [x] **T09 — Implementar `tempo_relativo` para Atrasadas (CA2, CA4, CA37)**
  - **Arquivos:** `tests/test_agrupamento.py`, `prazos/agrupamento.py`
  - **Ação:** Adicionar casos parametrizados `(prazo -> texto)` com `AGORA`: 07/12 23:59 -> `"venceu há 1 dia"` (dia de calendário, **não** 10 horas), 05/12 23:59 -> `"venceu há 3 dias"`, 08/12 09:00 -> `"venceu há 1 hora"`, 08/12 07:30 -> `"venceu há 2 horas"`, 08/12 09:40 -> `"venceu há 20 minutos"`, 08/12 09:59 -> `"venceu há 1 minuto"`. **Não** testar menos de 1 minuto (pergunta em aberto 1 da spec).
  - **Critério Red:** Confirmar falha (`ImportError` de `tempo_relativo`).
  - **Critério Green:** Implementar o ramo do prazo anterior ao agora: diferença de datas de calendário se o prazo é num dia anterior; senão, horas completas (`>= 1 h`) ou minutos, com singular só para 1.
  - **Verificação:** `python -m pytest tests/test_agrupamento.py -v`
  - **Commit:** `Descreve tempo relativo de entregas atrasadas`

- [x] **T10 — Implementar `tempo_relativo` para Hoje e Próximos 7 dias (CA5, CA6)**
  - **Arquivos:** `tests/test_agrupamento.py`, `prazos/agrupamento.py`
  - **Ação:** Adicionar casos parametrizados: 08/12 18:00 -> `"até 18:00"` (CA5), 08/12 sem horário -> `"até 23:59"`, 08/12 10:00 (igual ao agora) -> `"até 10:00"`, 09/12 -> `"em 1 dia"` (CA6), 12/12 -> `"em 4 dias"`, 15/12 -> `"em 7 dias"`. Adicionar a regra 6 da seção 5 da spec (texto coerente com o grupo): para cada entrega de `agrupar`, o texto começa com `venceu há` em `atrasadas`, `até` em `hoje` e `em` em `proximos`.
  - **Critério Red:** Confirmar falha nos novos casos.
  - **Critério Green:** Completar `tempo_relativo` com `"até HH:MM"` para o mesmo dia e `"em N dia(s)"` para os próximos dias.
  - **Verificação:** `python -m pytest tests/test_agrupamento.py -v`
  - **Commit:** `Descreve tempo relativo de hoje e dos próximos dias`

---

### Fase 5: Invariantes, Refatoração e Auditoria de Conformidade

- [ ] **T11 — Testar invariantes de domínio (spec, seção 5; tradução técnica no `plano.md`, seção 1)**
  - **Arquivos:** `tests/test_agrupamento.py`
  - **Ação:** Adicionar testes (devem passar de primeira; se algum falhar, corrigir o código na mesma tarefa e registrar no commit):
    - **Imutabilidade:** a lista passada e as `Entrega` dentro dela ficam iguais depois de `agrupar` (comparar uma cópia).
    - **Partição:** com um conjunto misto de 8 entregas, nenhuma `id` aparece em dois grupos, e a soma dos três grupos é igual ao número de pendentes dentro da janela.
    - **Determinismo:** duas chamadas com os mesmos argumentos devolvem `Visao` igual.
    - **Pureza:** `grep -nE "now\(|print\(|open\(" prazos/agrupamento.py prazos/modelo.py prazos/datas.py` não encontra nada.
  - **Critério Red:** Aceito não haver Red aqui (são testes de caracterização). Se tudo passar, registrar isso no commit.
  - **Verificação:** `python -m pytest -v`
  - **Commit:** `Adiciona testes dos invariantes da visão de prazos`

- [ ] **T12 — Refatoração e auditoria contra SPEC-001**
  - **Arquivos:** `prazos/agrupamento.py`, `prazos/modelo.py`, `tests/test_agrupamento.py`
  - **Ação:** Extrair a constante `JANELA_DIAS = 7`, extrair uma função auxiliar `_grupo_de(entrega, agora)` compartilhada por `agrupar` e `tempo_relativo` (a regra de classificação deve existir **uma vez só**), remover duplicação de formatação de singular/plural e conferir que nenhum teste foi enfraquecido. Auditar o `git diff` garantindo que só os arquivos listados na seção 3 do `plano.md` foram alterados e que `docs/prd.md`, `docs/design.md`, `docs/spec.md`, `docs/constituicao.md` e a `main` continuam intactos. Conferir, critério por critério, que CA2 a CA11, CA27, CA28 e CA37 têm teste.
  - **Verificação Final:** `python -m pytest -v && git status -s`
  - **Commit:** `Refatora agrupamento e audita conformidade com SPEC-001`

---

## Matriz de Rastreabilidade (critério -> tarefa)

| Critério | Tarefa |
| :--- | :--- |
| CA2 | T04, T09 |
| CA3 | T05 |
| CA4 | T04, T09 |
| CA5 | T05, T10 |
| CA6 | T06, T10 |
| CA7 | T06 |
| CA8 | T07 |
| CA9 | T06 |
| CA10 | T06 |
| CA11 | T08 |
| CA27 | T07, T08 |
| CA28 | T07 |
| CA37 | T04, T09 |
