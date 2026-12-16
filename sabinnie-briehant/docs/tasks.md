# Tarefas — Score de Aderência de Prospects

**Entradas:** `docs/spec.md` · `docs/constituicao.md` · `docs/plano.md` · **Data:** 16/12/2026

## Protocolo de cada tarefa

1. **Red:** escrever o teste com o valor esperado **da spec ou do plano, seção 6**. Rodar e ver a falha esperada.
2. **Green:** escrever o mínimo de código para passar. Rodar a suíte inteira.
3. **Diff:** a dupla lê o diff (`git diff`), confere com a spec e com a constituição e anota em `docs/revisao.md` qualquer coisa rejeitada, corrigida ou aceita com ressalva.
4. **Commit:** um commit por tarefa, em Conventional Commits.

Todos os comandos rodam a partir de `sabinnie-briehant/`. Um teste só é aceito se o valor esperado tiver sido calculado à mão (princípio 5).

---

## Fase 0 — Ambiente

### T01 — Projeto Python e pytest
- **Arquivos:** `pyproject.toml`, `requirements-dev.txt`, `radar/__init__.py`, `tests/test_sanidade.py`, `../.gitignore` (+ `.pytest_cache/`).
- **Ação:**
  - instalar Python 3.12 e `pytest`;
  - configurar `[tool.pytest.ini_options]` com `pythonpath = ["."]` e `testpaths = ["tests"]`;
  - escrever um teste de sanidade que importa `radar`.
- **Red:** `pytest -q` falha com `ModuleNotFoundError: No module named 'radar'`.
- **Green:** `pytest -q` mostra `1 passed`.
- **Verificação:** `py -m pytest -q`
- **Commit:** `chore(radar): configura projeto python com pytest`

## Fase 1 — Regras puras (`radar/regras.py`, `radar/modelos.py`)

### T02 — Faixas de aderência
- **Arquivos:** `radar/modelos.py` (`Faixa`), `radar/regras.py`, `tests/test_regras.py`.
- **Ação:** `faixa(score)`.
- **Red:** testes com 0 → BAIXA, 49 → BAIXA, 50 → MEDIA, 70 → MEDIA, 71 → ALTA, 100 → ALTA. Falham com `ImportError`.
- **Green:** os 6 testes passam.
- **Verificação:** `py -m pytest -v tests/test_regras.py -k faixa`
- **Commit:** `feat(regras): calcula faixa de aderência`

### T03 — Porte e capital social (R2)
- **Arquivos:** `radar/modelos.py` (`Porte`), `radar/regras.py`, `tests/test_regras.py`.
- **Ação:** `pontos_porte` e `pontos_capital(Decimal)`.
- **Red:**
  - porte: DEMAIS → 15, EPP → 8, ME → 3;
  - capital: `Decimal("10000000.00")` → 10, `"9999999.99"` → 7, `"1000000.00"` → 7, `"999999.99"` → 4, `"100000.00"` → 4, `"99999.99"` → 1, `"50000"` → 1.
- **Green:** todos passam.
- **Verificação:** `py -m pytest -v tests/test_regras.py -k "porte or capital"`
- **Commit:** `feat(regras): pontua porte e capital social`

### T04 — Maturidade operacional (R3)
- **Arquivos:** `radar/regras.py`, `tests/test_regras.py`.
- **Ação:** `anos_completos(abertura, referencia)` e `pontos_maturidade(anos)`.
- **Red:**
  - 16/12/2016 → 10 anos e 17/12/2016 → 9 anos (referência 16/12/2026);
  - 29/02/2020 com referência 28/02/2021 → 0 anos, e com referência 01/03/2021 → 1 ano;
  - pontos: 10 → 15, 9 → 10, 5 → 10, 4 → 5, 2 → 5, 1 → 0, 0 → 0.
- **Green:** todos passam.
- **Verificação:** `py -m pytest -v tests/test_regras.py -k "anos or maturidade"`
- **Commit:** `feat(regras): calcula anos completos e pontos de maturidade`

### T05 — Aderência do CNAE (R1)
- **Arquivos:** `radar/regras.py`, `tests/test_regras.py`.
- **Ação:** `pontos_cnae(principal, secundarios)` com normalização de dígitos, tabela por divisão e exceção `691`.
- **Red:**
  - `"2229-3/99"` → 30;
  - `"4120-4/00"` → 22;
  - `"6911-7/01"` → 15 e `"6920-6/01"` → 0;
  - principal `"9511-8/00"` com secundário `"4744-0/01"` → 15;
  - secundário `"4120-4/00"` → 11 e secundário `"4930-2/02"` → 7;
  - principal Construção com secundário Varejo → 22;
  - `None` e `()` → 0;
  - `"6911701"` (sem máscara) → 15.
- **Green:** todos passam.
- **Verificação:** `py -m pytest -v tests/test_regras.py -k cnae`
- **Commit:** `feat(regras): pontua aderência do cnae principal e secundários`

### T06 — Validação da análise contextual (R4)
- **Arquivos:** `radar/modelos.py` (`AnaliseContextual`), `radar/regras.py`, `tests/test_regras.py`.
- **Ação:** `analise_valida(a)`.
- **Red:**
  - aceitas: 0 pontos com 2 tópicos, 30 pontos com 5 tópicos e 3 alertas;
  - recusadas: -1, 31, 1 tópico, 6 tópicos, 4 alertas e pontos `24.5` (não inteiro).
- **Green:** todos passam.
- **Verificação:** `py -m pytest -v tests/test_regras.py -k analise`
- **Commit:** `feat(regras): valida análise contextual registrada`

## Fase 2 — Avaliação de uma empresa (`radar/score.py`)

### T07 — Gatekeeper e dados incompletos (2.1, HS1, HS7, seção 5)
- **Arquivos:** `radar/modelos.py` (`Situacao`, `Empresa`, `ItemScore`, `Avaliacao`), `radar/score.py`, `tests/test_score.py`.
- **Ação:** `avaliar_empresa(e, referencia)` decide o grupo: gatekeeper primeiro, depois cadastro completo.
- **Red:**
  - BAIXADA, SUSPENSA, INAPTA, NULA e `None` → `descartada_situacao`, com score `None`;
  - INAPTA sem capital → `descartada_situacao`, sem motivos de incompletude;
  - sem capital → `dados_incompletos`, motivo "capital social não informado pela Receita" e item capital com 0;
  - capital `Decimal("0")` → idem;
  - sem porte → "porte não informado pela Receita";
  - abertura 01/01/2027 → "data de abertura inválida";
  - sem porte e sem capital → um único resultado com 2 motivos;
  - sem CNAE, mas completa → `ranking`.
- **Green:** todos passam.
- **Verificação:** `py -m pytest -v tests/test_score.py -k "gatekeeper or incompleta"`
- **Commit:** `feat(score): aplica gatekeeper cadastral e regra de dados incompletos`

### T08 — Score, composição e alternativa A (2.2, R5, R6, R8, HS2, HS3, HS6)
- **Arquivos:** `radar/score.py`, `tests/test_score.py`.
- **Ação:** calcular o objetivo, o contextual e a aderência, montar os `itens` com fonte e marcar `ia_pendente`.
- **Red:**
  - exemplo HS2 → objetivo **70**;
  - exemplo ME/Hotelaria → **24**;
  - 70 + análise 24 → **94**, ALTA;
  - 70 sem análise → **70**, MEDIA, pendente, contextual 0;
  - 70 com análise de 31 pontos → **70**, MEDIA, pendente, sem tópicos exibidos;
  - soma dos `itens` == aderência;
  - fontes "Receita Federal — cadastro CNPJ" nos 4 itens objetivos e "Análise contextual (IA)" no contextual;
  - mesma entrada duas vezes → avaliações iguais.
- **Green:** todos passam.
- **Verificação:** `py -m pytest -v tests/test_score.py -k "score or composicao or pendente"`
- **Commit:** `feat(score): calcula score de aderência com composição explicada`

## Fase 3 — Resultado e ranking

### T09 — Ranking, grupos e erros (R7, HS5, invariantes 1, 8 e 9, seção 5)
- **Arquivos:** `radar/modelos.py` (`Resultado`), `radar/score.py`, `tests/test_score.py`.
- **Ação:** `gerar_resultado(empresas, referencia)` e `filtrar_por_faixa`.
- **Red:**
  - empate na aderência → maior objetivo primeiro;
  - mesmo objetivo → maior capital primeiro;
  - mesmo capital → menor CNPJ primeiro;
  - toda empresa aparece em exatamente um grupo;
  - o filtro ALTA mantém a ordem relativa;
  - lista só com inativas → `mensagem == "Nenhuma empresa ativa encontrada"`;
  - `referencia=None` → `ValueError("A data de referência é obrigatória.")`.
- **Green:** todos passam.
- **Verificação:** `py -m pytest -v tests/test_score.py -k "ranking or resultado"`
- **Commit:** `feat(score): ordena ranking com desempates e separa grupos`

### T10 — Lista de demonstração (plano, seção 6)
- **Arquivos:** `radar/dados_prospects.py`, `tests/test_dados_prospects.py`.
- **Ação:** cadastrar as 15 empresas fictícias do plano.
- **Red:** teste de integração com a referência 16/12/2026:
  - ordem do ranking pelos nomes 1 a 10;
  - aderências `[94, 89, 74, 70, 70, 67, 44, 37, 34, 14]`;
  - faixas: 3 alta, 3 média e 4 baixa;
  - 2 descartadas e 3 incompletas;
  - nomes e motivos das incompletas;
  - todos os CNPJs com 14 dígitos e únicos.

  Falha com `ImportError`.
- **Green:** passa sem mudar `score.py`. Se precisar mudar, a mudança vira item em `revisao.md`.
- **Verificação:** `py -m pytest -v tests/test_dados_prospects.py`
- **Commit:** `feat(dados): adiciona lista fixa de empresas de demonstração`

### T11 — Demonstração no terminal (R9)
- **Arquivos:** `radar/__main__.py`, `tests/test_cli.py`.
- **Ação:** `python -m radar --data-referencia 2026-12-16` imprime:
  - os contadores;
  - o ranking (posição, nome, faixa, objetivo, contextual, aderência e o selo "análise da IA pendente");
  - a lista de dados incompletos com os motivos;
  - a composição da 1ª empresa com as descrições da R9.

  Sem argumento, encerra com a mensagem de data obrigatória.
- **Red:** o teste usa `capsys` e confere:
  - "Plásticos Horizonte" na 1ª linha do ranking;
  - "2 empresas descartadas (situação cadastral diferente de ATIVA)";
  - "Score objetivo (Receita)" e a descrição R9;
  - sem data, o código de saída é ≠ 0.
- **Green:** passa.
- **Verificação:** `py -m pytest -v tests/test_cli.py` e `py -m radar --data-referencia 2026-12-16`
- **Commit:** `feat(cli): adiciona demonstração do ranking no terminal`

## Fase 4 — Revisão e evidência

### T12 — Fechar `revisao.md`
- **Arquivos:** `docs/revisao.md`. É criado em T01 e preenchido a cada **Diff**.
- **Ação:**
  - conferir que há pelo menos 3 decisões reais em Rejeitado, Corrigido ou Aceito com ressalva. Uma delas é obrigatória: o caminho intermediário, em vez de base completa com IA ao vivo ou de corte total;
  - colar a saída **real e sem edição** de `py -m pytest -v`.
- **Verificação:** `py -m pytest -v` com todos os testes passando.
- **Commit:** `docs(revisao): registra decisões da revisão e evidência dos testes`
