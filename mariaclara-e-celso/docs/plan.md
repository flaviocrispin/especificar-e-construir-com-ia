# Plano Técnico: Visão de Prazos por Urgência

**Spec de Referência:** `docs/spec.md`
**Decisões de arquitetura aplicadas:** `docs/design.md` (módulos, modelo e funções puras) e `docs/prd.md` (premissas)

> O template original citava uma constituição do projeto (`.specify/memory/constitution.md`). Este repositório não tem esse arquivo, então as regras abaixo vêm do `design.md` e do `prd.md`.

## 1. Contexto Técnico e Decisões de Arquitetura

* **Linguagem e Runtime:** Python 3.10+ (apenas biblioteca padrão: `dataclasses`, `datetime`, `unicodedata`; sem dependências em tempo de execução).
* **Framework de Testes:** `pytest` (só desenvolvimento). Como ainda não existe `pyproject.toml`, ele é criado na primeira tarefa com `pythonpath = ["."]`, conforme o `design.md`.
* **Raiz do código:** `mariaclara-e-celso/projeto-final/`. Todos os caminhos abaixo são relativos a essa pasta.
* **Conformidade com o design:**
  * **Funções puras:** nenhuma chamada a `datetime.now`, `print` ou `open` no código desta funcionalidade. O "agora" é parâmetro.
  * **Sem mutação:** as funções recebem a lista e devolvem estruturas novas.
  * **Fuso:** `FUSO = timezone(timedelta(hours=-3))`, deslocamento fixo. `zoneinfo` é proibido (no Windows exigiria `tzdata`).
  * **Normalização de texto:** `chave_texto` aplica NFKD, remove marcas de acento, `casefold()` e `strip()`. Ela fica em `modelo.py`, porque o `design.md` não fixa o módulo e `operacoes.py` (duplicatas) só pode depender de `modelo` e `datas`.
  * **Ordem dentro do grupo:** chave `(dueAt, chave_texto(courseName))`.
* **Direção das dependências:** `agrupamento` → `modelo` e `datas`. Nada importa `agrupamento` além do futuro `cli`.

## 2. Contrato Público

```python
# prazos/modelo.py
@dataclass(frozen=True)
class Entrega:
    id: int
    title: str
    dueAt: datetime            # com fuso UTC−3
    courseName: str
    type: str | None = None
    url: str | None = None
    done: bool = False

def chave_texto(texto: str) -> str: ...

# prazos/datas.py
FUSO: timezone                 # UTC−3

# prazos/agrupamento.py
@dataclass(frozen=True)
class Visao:
    atrasadas: list[Entrega]
    hoje: list[Entrega]
    proximos: list[Entrega]
    resumo: str

def agrupar(entregas: list[Entrega], agora: datetime) -> Visao: ...
def tempo_relativo(entrega: Entrega, agora: datetime) -> str: ...
```

**Algoritmo de `agrupar`:**
1. Se `agora.tzinfo is None`, levantar `ValueError("agora precisa ter fuso horário")`.
2. Converter `agora` com `.astimezone(FUSO)`. Definir `hoje = agora.date()` e `limite = hoje + timedelta(days=7)`.
3. Descartar as entregas com `done == True`.
4. Classificar cada pendente: `dueAt < agora` → atrasadas; senão, se `dueAt.date() == hoje` → hoje; senão, se `dueAt.date() <= limite` → próximos; senão, descartar. (Como `dueAt >= agora` e a data não é hoje, a data é posterior a hoje.)
5. Ordenar cada grupo por `(dueAt, chave_texto(courseName))`.
6. Montar o resumo a partir de `len(atrasadas)` e `len(hoje)`.

**Algoritmo de `tempo_relativo`:** converte `dueAt` e `agora` para `FUSO`, compara as datas de calendário e escolhe o texto pela tabela da seção 2 da spec. O grupo é deduzido do próprio prazo, com a mesma regra do passo 4, para não precisar de parâmetro extra.

## 3. Estrutura de Arquivos Afetados

O escopo técnico fica restrito a estes arquivos dentro de `mariaclara-e-celso/projeto-final/`:

```text
pyproject.toml               # [NOVO] configura o pytest (pythonpath = ["."])
prazos/
├── __init__.py              # [NOVO] vazio
├── modelo.py                # [NOVO] Entrega e chave_texto
├── datas.py                 # [NOVO] apenas FUSO nesta funcionalidade
└── agrupamento.py           # [NOVO] Visao, agrupar e tempo_relativo
tests/
├── test_modelo.py           # [NOVO] Entrega, FUSO e chave_texto
└── test_agrupamento.py      # [NOVO] Casos CA2 a CA11, CA27, CA28, CA37 e invariantes
```

Fora dessa lista, **nenhum arquivo** pode mudar. Em especial: `docs/prd.md`, `docs/design.md`, `docs/spec.md`, `.gitignore`, `.claude/settings.json` e tudo fora de `mariaclara-e-celso/`.

## 4. Estratégia de Testes

* Cada critério de aceite (CA) da spec vira pelo menos um teste, com o `agora` fixo em `2026-12-08 10:00` (UTC−3). Os testes citam o CA no nome (`test_ca02_...`).
* Os testes usam uma função auxiliar `entrega(id, curso, titulo, dia, hora=None, done=False)` dentro de `tests/test_agrupamento.py` para montar `Entrega` com `dueAt` no `FUSO` (sem horário = 23:59).
* Casos parametrizados com `pytest.mark.parametrize` para as bordas dos grupos e do tempo relativo.
* Testes de invariante: lista de entrada intacta, nenhuma entrega em dois grupos, "agora" em UTC dá o mesmo resultado que em UTC−3, "agora" sem fuso levanta `ValueError`.

## 5. Riscos e Pontos de Atenção

* **Prazo igual ao agora:** `dueAt == agora` cai em **Hoje** (não é "anterior"). Há teste explícito, porque `<` e `<=` trocados são o erro mais provável.
* **Atrasada de ontem às 23:59:** conta em **dias de calendário** (`1 dia`), não em horas (10 h). Há teste explícito (CA2).
* **Limite de 7 dias:** inclusivo. Testar o dia +7 (entra) e o dia +8 (não entra).
* **Viradas de mês, de ano e fevereiro** vêm da aritmética de `date`, mas ficam cobertas por CA9 e CA10 para impedir uma implementação manual de datas.
* **Pergunta em aberto 1 da spec** (atrasada há menos de 1 minuto) fica sem teste e sem tratamento especial até a dupla decidir.
