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

- [x] **T11 — Testar invariantes de domínio (spec, seção 5; tradução técnica no `plano.md`, seção 1)**
  - **Arquivos:** `tests/test_agrupamento.py`
  - **Ação:** Adicionar testes (devem passar de primeira; se algum falhar, corrigir o código na mesma tarefa e registrar no commit):
    - **Imutabilidade:** a lista passada e as `Entrega` dentro dela ficam iguais depois de `agrupar` (comparar uma cópia).
    - **Partição:** com um conjunto misto de 8 entregas, nenhuma `id` aparece em dois grupos, e a soma dos três grupos é igual ao número de pendentes dentro da janela.
    - **Determinismo:** duas chamadas com os mesmos argumentos devolvem `Visao` igual.
    - **Pureza:** `grep -nE "now\(|print\(|open\(" prazos/agrupamento.py prazos/modelo.py prazos/datas.py` não encontra nada.
  - **Critério Red:** Aceito não haver Red aqui (são testes de caracterização). Se tudo passar, registrar isso no commit.
  - **Verificação:** `python -m pytest -v`
  - **Commit:** `Adiciona testes dos invariantes da visão de prazos`

- [x] **T12 — Refatoração e auditoria contra SPEC-001**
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

---

# Parte 2 — Tarefas: Usar o Organizador pelo Terminal (SPEC-002)

**Baseado em:** `plano.md`, Parte 2
**Protocolo:** o mesmo da Parte 1 (`Red -> Green -> Diff -> Commit`), com mensagens no padrão do repositório (`feat: ... (T13)`).
**Ordem:** Etapa A (T13 a T19). As tarefas das Etapas B e C são escritas quando a Etapa A fechar, com `git push` no fim de cada etapa.

### Etapa A: Ver

- [x] **T13 — `formatar` (CA26, CA14, CA-A1, CA-A3)**
  - **Arquivos:** `tests/test_formatar.py`, `prazos/agrupamento.py`
  - **Ação:** Escrever testes que comparam o texto inteiro:
    - as entregas da seção 1 do protótipo dão exatamente a saída da seção 1 (CA26);
    - nenhum grupo com entregas dá `"Nenhuma entrega pendente nos próximos 7 dias."` (CA14);
    - só atrasadas dão o resumo e ATRASADAS, sem HOJE nem PRÓXIMOS 7 DIAS (CA-A1, protótipo, seção 3);
    - com o "agora" em 02/01/2027 às 10:00, uma atrasada de 20/12/2026 aparece como `20/12 às 23:59, venceu há 13 dias` (CA-A3).
  - **Critério Red:** `ImportError` de `formatar`.
  - **Critério Green:** `formatar(visao, agora)`, como na seção 2 do plano (Parte 2).
  - **Commit:** `feat: formata a visão como no protótipo (T13)`

- [x] **T14 — `ler_agora` (base do CA41)**
  - **Arquivos:** `tests/test_datas.py`, `prazos/datas.py`, `prazos/modelo.py`
  - **Ação:** Casos parametrizados:
    - `"08/12/2026 10:00"` dá `datetime(2026, 12, 8, 10, 0, tzinfo=FUSO)`;
    - `"30/02/2026 10:00"`, `"8/12/2026 10:00"`, `"08/12/2026"`, `"08/12/2026 24:00"` e `"amanhã"` levantam `EntradaInvalida` com a mensagem do CA41.
  - **Critério Red:** `ImportError` de `ler_agora`.
  - **Critério Green:** expressão regular `\d{2}/\d{2}/\d{4} \d{2}:\d{2}` com `fullmatch`, e `datetime(...)` dentro de `try` para validar a data. `EntradaInvalida` é criada em `modelo.py`.
  - **Commit:** `feat: lê a opção --agora no horário da Bahia (T14)`

- [x] **T15 — Converter `Entrega` de e para `dict`**
  - **Arquivos:** `tests/test_modelo.py`, `prazos/modelo.py`
  - **Ação:** Testes de ida e volta (`de_dict(para_dict(e)) == e`), do formato de `dueAt` (`"2026-12-12T23:59:00-03:00"`) e de `de_dict` levantando erro quando falta um campo, quando um tipo está errado (por exemplo, `id` como texto) e quando o `dueAt` não tem fuso.
  - **Critério Red:** `ImportError` de `de_dict`.
  - **Critério Green:** `para_dict` com `dueAt.isoformat()`. `de_dict` valida os tipos e usa `datetime.fromisoformat`.
  - **Commit:** `feat: converte entregas de e para o formato do arquivo (T15)`

- [x] **T16 — `armazenamento.ler`**
  - **Arquivos:** `tests/test_armazenamento.py`, `prazos/armazenamento.py`, `prazos/modelo.py`
  - **Ação:** Com `tmp_path`, testar que:
    - um arquivo inexistente dá `[]`;
    - um arquivo válido dá as `Entrega`;
    - JSON quebrado, versão diferente de 1, falta de `"entregas"` e uma entrega inválida levantam `ArquivoIlegivel` com o caminho;
    - em todos os casos de erro, os bytes do arquivo ficam iguais;
    - `CAMINHO_PADRAO` termina em `projeto-final/prazos.json`.
  - **Critério Red:** `ModuleNotFoundError` de `prazos.armazenamento`.
  - **Critério Green:** `json.loads(caminho.read_text(encoding="utf-8"))` e `de_dict` para cada entrega, com `raise ArquivoIlegivel(caminho) from erro`.
  - **Commit:** `feat: lê o arquivo de entregas (T16)`

- [x] **T17 — CLI: ver (CA39, CA-A2, CA14)**
  - **Arquivos:** `tests/test_cli.py`, `prazos/cli.py`, `prazos/__main__.py`
  - **Ação:** Testes com `main([...], relogio=...)` e `capsys`:
    - `--agora "08/12/2026 10:00" --arquivo roteiro.json`, com uma entrega às 09:00, mostra "venceu há 1 hora", qualquer que seja o relógio (CA39);
    - sem `--agora`, com o relógio em 08/12/2026 às 13:00 em UTC, a saída é igual à de `--agora "08/12/2026 10:00"` (CA-A2);
    - um arquivo inexistente mostra a mensagem do CA14 com código 0.
  - **Critério Red:** `ModuleNotFoundError` de `prazos.cli`.
  - **Critério Green:** `ParserEmPortugues` com `--agora`, `--arquivo` e `--debug`. `main` lê o arquivo, chama `agrupar` e `formatar` e imprime. `__main__.py` chama `main`.
  - **Commit:** `feat: mostra a visão pelo terminal (T17)`

- [x] **T18 — CLI: erros da visão (CA41, CA35, CA42, CA38 parte A)**
  - **Arquivos:** `tests/test_cli.py`, `prazos/cli.py`
  - **Ação:** Testes:
    - `--agora "30/02/2026 10:00"` mostra a mensagem do CA41 no stderr, com código 2 (CA41);
    - um arquivo corrompido mostra a mensagem do protótipo, seção 8, com o caminho, sem `Traceback`, com código 1, e o arquivo fica com os mesmos bytes (CA35);
    - a mesma situação com `--debug` mostra a mensagem e depois `Traceback` (CA42);
    - `apagar 3` mostra `Comando desconhecido: "apagar". Os comandos são registrar e concluir. Exemplos no README.`, sem "usage:" nem "error:", com código 2 (CA38 parte A).
  - **Critério Red:** as mensagens não batem, ou o argparse sai com `SystemExit`.
  - **Critério Green:** `ErroDeUso`, `ParserEmPortugues.error()` e o tratamento de `EntradaInvalida` e `ArquivoIlegivel` na `main`, com `traceback.print_exc()` só com `--debug`.
  - **Commit:** `feat: mostra erros da visão em português (T18)`

- [x] **T19 — Roteiro da demonstração (objetivo O1 do PRD)**
  - **Arquivos:** `demo/roteiro.json`, `tests/test_roteiro.py`
  - **Ação:** Montar o `roteiro.json` da jornada da SPEC-002 (resumo "2 atrasadas, 1 para hoje", os três grupos, uma concluída e uma fora da janela). Escrever **à mão, antes de rodar**, o gabarito da saída com `--agora "08/12/2026 10:00"`, e testar `main` contra ele.
  - **Critério Red:** o arquivo ainda não existe.
  - **Verificação:** `python -m prazos --agora "08/12/2026 10:00" --arquivo demo/roteiro.json` no terminal, conferindo os acentos.
  - **Commit:** `test: adiciona o roteiro da demonstração com gabarito (T19)`

### Etapa B: Concluir

- [x] **T20 — `armazenamento.salvar` com gravação atômica**
  - **Arquivos:** `tests/test_armazenamento.py`, `prazos/armazenamento.py`
  - **Ação:** Testes:
    - `ler(salvar(...))` devolve as mesmas entregas;
    - o arquivo gravado tem `"versao": 1`, acentos legíveis (sem `\u00e1`) e nenhum `.tmp` sobrando;
    - um `.tmp` que sobrou de uma gravação anterior não atrapalha;
    - se a troca (`os.replace`) falhar, o arquivo original continua com os mesmos bytes.
  - **Critério Red:** `ImportError` de `salvar`.
  - **Commit:** `feat: grava o arquivo de entregas sem deixá-lo pela metade (T20)`

- [x] **T21 — `operacoes.concluir` (CA29, CA30, CA31)**
  - **Arquivos:** `tests/test_operacoes.py`, `prazos/operacoes.py`
  - **Ação:** Testes:
    - concluir a #3 devolve uma lista nova com a #3 `done=True`, as outras iguais e a lista original intacta (CA29);
    - a #9 levanta `EntradaInvalida("Entrega #9 não encontrada. Veja os números na visão: python -m prazos")` (CA30);
    - a #3 já concluída levanta `EntradaInvalida("Entrega #3 já está concluída.")` (CA31).
  - **Critério Red:** `ModuleNotFoundError` de `prazos.operacoes`.
  - **Commit:** `feat: conclui uma entrega pelo número (T21)`

- [x] **T22 — CLI: concluir (CA29, CA30, CA31, CA35 parte B, CA38 parte B)**
  - **Arquivos:** `tests/test_cli.py`, `tests/test_roteiro.py`, `prazos/cli.py`
  - **Ação:** Testes com `main`:
    - `concluir 3` mostra "Entrega #3 concluída: [Cálculo II] Lista 3", com código 0, e o arquivo passa a ter a #3 com `done: true` (CA29);
    - `concluir 9` e `concluir 3` (de novo) mostram as mensagens do CA30 e do CA31 no stderr, com código 1 e o arquivo com os mesmos bytes;
    - um arquivo corrompido não é alterado (CA35 parte B);
    - `concluir` sem número mostra "Faltou informar o número da entrega. Exemplos no README.", com código 2 (CA38 parte B);
    - jornada da SPEC-002, passos 2 e 3: numa cópia do roteiro, `concluir 1` seguido da visão dá o segundo gabarito da T19.
  - **Critério Red:** a mensagem "ainda não está disponível" da T18.
  - **Commit:** `feat: conclui entregas pelo terminal (T22)`

- [x] **T23 — Opções em qualquer posição e ajuda em português (encontrado na T18)**
  - **Arquivos:** `tests/test_cli.py`, `prazos/cli.py`
  - **Ação:** Testes:
    - `concluir 3 --arquivo X --agora "..."` funciona igual a `--arquivo X --agora "..." concluir 3`;
    - `--help` e `concluir --help` mostram "mostra esta ajuda", e não "show this help message".
  - **Critério Red:** "Não entendi o comando" e o texto em inglês.
  - **Commit:** `fix: aceita opções depois do comando e mostra a ajuda em português (T23)`

### Etapa C: Registrar

- [x] **T24 — `ler_data` (CA18, CA19, CA20, CA12, CA22)**
  - **Arquivos:** `tests/test_datas.py`, `prazos/datas.py`
  - **Ação:** Casos parametrizados, com o `AGORA` em 08/12/2026 às 10:00:
    - `"12/12/2026"` dá 12/12/2026, e `"12/12"` dá 12/12/2026 (CA18);
    - `"08/12"` dá 08/12/2026, porque hoje conta como "não passou";
    - `"01/12"` dá 01/12/2027 (CA20);
    - com o "agora" em 30/12/2026, `"03/01"` dá 03/01/2027 (CA19);
    - `"30/02/2026"`, `"amanhã"` e `"8/12"` dão a mensagem do CA12;
    - `"29/02"` dá `Data inválida: "29/02" seria 29/02/2027, que não existe. Use DD/MM/AAAA ou DD/MM.` (CA22).
  - **Commit:** `feat: lê a data da entrega e escolhe o ano (T24)`

- [x] **T25 — `ler_horario` (CA23)**
  - **Arquivos:** `tests/test_datas.py`, `prazos/datas.py`
  - **Ação:** `None` dá 23:59; `"09:00"`, `"00:00"` e `"23:59"` são lidos; `"24:00"`, `"18h"`, `"9:00"` e `"18:60"` dão a mensagem do CA23.
  - **Commit:** `feat: lê o horário da entrega (T25)`

- [x] **T26 — `operacoes.registrar`: campos e número (CA13, CA32, CA34, CA1, CA15)**
  - **Arquivos:** `tests/test_operacoes.py`, `prazos/operacoes.py`
  - **Ação:** Testes:
    - matéria ou título em branco (ou só espaços) dão as mensagens do CA13;
    - espaços nas pontas são removidos;
    - sem entregas, a nova é a #1 com o prazo às 23:59 (CA1, CA34) ou no horário dado (CA15);
    - com #1, #2 e #3 (a #2 concluída), a nova é a #4, e as outras mantêm os números (CA32);
    - a lista recebida não muda.
  - **Commit:** `feat: registra uma entrega com número novo (T26)`

- [x] **T27 — Duplicatas (CA24, CA36, CA25, CA33)**
  - **Arquivos:** `tests/test_operacoes.py`, `prazos/operacoes.py`
  - **Ação:** Com a #3 [Cálculo II] Lista 3 em 12/12:
    - `"cálculo ii "` + `"Lista 3"` + 12/12/2026 23:59 e `"Calculo II"` + `"Lista 3"` + 12/12/2026 dão "Essa entrega já está registrada (#3)." (CA24, CA36);
    - o mesmo com 15/12 é a #4 (CA25);
    - com a #3 concluída, é a #4 (CA33).
  - **Commit:** `feat: recusa entregas duplicadas (T27)`

- [x] **T28 — Avisos (CA16, CA17, CA20, CA21)**
  - **Arquivos:** `tests/test_operacoes.py`, `prazos/operacoes.py`, `prazos/datas.py`, `prazos/agrupamento.py`
  - **Ação:** Testes:
    - 20/12/2026 dá "Vence daqui a 12 dias; aparecerá na visão a partir de 13/12." (CA16);
    - 01/12/2026 dá "Atenção: este prazo já passou." (CA17);
    - "01/12" dá só o aviso de fora da janela, com "a partir de 24/11/2027" (CA20);
    - "08/12" às 09:00 dá o aviso de prazo passado (CA21);
    - 15/12 (o 7º dia) não dá aviso.
  - **Green:** mover `JANELA_DIAS` para `datas.py`.
  - **Commit:** `feat: avisa prazo passado e fora da janela no registro (T28)`

- [x] **T29 — CLI: registrar (CA1, CA15, CA34, CA40, CA35 parte C, CA38 parte C e os erros por terminal)**
  - **Arquivos:** `tests/test_cli.py`, `prazos/cli.py`
  - **Ação:** Testes com `main`:
    - a confirmação do CA15, e a do CA20 com o ano (`01/12/2027 às 23:59`) e o aviso na linha seguinte;
    - um arquivo inexistente é criado com a #1 (CA34), e a entrega aparece na visão em seguida (CA1);
    - `--arquivo demo.json` grava em `demo.json` e não muda o arquivo padrão (CA40, com `monkeypatch`);
    - uma data, um horário, uma matéria em branco ou uma duplicata inválidos saem com código 1, a mensagem no stderr e o arquivo com os mesmos bytes;
    - um arquivo corrompido não é sobrescrito (CA35 parte C);
    - `registrar "Cálculo II" "Lista 3"` dá "Faltou informar a data. Exemplos no README." (CA38 parte C).
  - **Commit:** `feat: registra entregas pelo terminal (T29)`

- [x] **T30 — Jornada completa e README**
  - **Arquivos:** `tests/test_roteiro.py`, `README.md`
  - **Ação:** Testar os passos 4 e 5 da jornada da SPEC-002, numa cópia do roteiro: `registrar "Cálculo II" "Prova 2" 20/12` dá a #7 com o aviso de 12 dias, e `registrar "Física I" "Lista 5" 30/02/2026` dá o erro do CA12. Os gabaritos são escritos à mão antes. No README, tirar o "Em construção".
  - **Commit:** `test: completa a jornada da demonstração com o registro (T30)`

### Etapa D: Modo interativo

- [x] **T31 — Prompt com os comandos (CA-I2 a CA-I6)**
  - **Arquivos:** `tests/test_interativo.py`, `prazos/cli.py`
  - **Ação:** Testes com `main(..., entrada=linhas(...))`:
    - a jornada dos passos 1 a 5 numa cópia do roteiro, com a saída igual à dos comandos avulsos e a #7 no arquivo (CA-I2);
    - `concluir 9` e depois `concluir 3` (CA-I3);
    - `apagar 3` e `interativo` dão a mensagem do CA-I4;
    - `sair`, o fim da entrada e Ctrl+C dão código 0, sem traceback (CA-I5);
    - aspas sem fechar dão a mensagem do CA-I6;
    - a linha vazia e o `-h` não encerram o modo.
  - **Commit:** `feat: adiciona o modo interativo (T31)`

- [ ] **T32 — Tela de abertura (CA-I1) e README**
  - **Arquivos:** `tests/test_interativo.py`, `prazos/tela.py`, `prazos/cli.py`, `README.md`
  - **Ação:** A saída começa com a tela (letreiro, nome, pergunta, grupos e comandos), e o primeiro prompt vem depois dela. README: o modo interativo na demonstração.
  - **Commit:** `feat: mostra a tela de abertura no modo interativo (T32)`

## Matriz de Rastreabilidade da Etapa A (critério -> tarefa)

| Critério | Tarefa |
| :--- | :--- |
| CA14 | T13, T17 |
| CA26 | T13, T19 |
| CA-A1 | T13 |
| CA-A2 | T17 |
| CA-A3 | T13 |
| CA35 | T16, T18 |
| CA38 (parte A) | T18 |
| CA39 | T17 |
| CA41 | T14, T18 |
| CA42 | T18 |
