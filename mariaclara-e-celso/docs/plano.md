# Plano Técnico: Visão de Prazos por Urgência

**Spec de Referência:** `docs/spec.md`
**Princípios:** `docs/constituicao.md`
**Decisões de arquitetura aplicadas:** `docs/design.md` (módulos, modelo e funções puras) e `docs/prd.md` (premissas)

**Conferência com a constituição:**
1. *Toda regra tem teste:* cada CA da spec vira teste (seção 4).
2. *Cálculo sem relógio nem arquivo:* `agrupar` e `tempo_relativo` recebem o `agora` e a lista como parâmetros (seção 1).
3. *Horário da Bahia:* tudo é convertido para `FUSO` (UTC−3) antes de comparar datas.
4. *Sem dependência nova:* só biblioteca padrão em tempo de execução; `pytest` entra só no desenvolvimento, porque é o framework de testes previsto no `design.md`.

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
* **Tradução das regras da spec para o código:**
  * "Entrega ainda não concluída" = `done == False`. O prazo da entrega é o campo `dueAt`, que já chega com fuso e, para entrega sem horário, às 23:59 (isso é resolvido no registro, por `datas.ler_data`).
  * "Abrir a visão não muda nada" (regra 3 da spec) = `agrupar` não altera a lista recebida nem as `Entrega` dentro dela; os grupos são listas novas.
  * "Mesmo momento, mesma visão" (regra 4) = o código não chama `datetime.now`, `print` nem `open`.
  * **Pré-condição técnica:** o `agora` precisa ser um `datetime` com fuso. Sem fuso, ele é ambíguo, e `agrupar` levanta `ValueError("agora precisa ter fuso horário")` sem calcular nada. Para a estudante isso nunca acontece: a CLI sempre passa o `agora` com fuso.
* **Fora do escopo técnico:** a função `formatar` (texto final da visão), a leitura e gravação do `prazos.json`, a CLI (`--agora`, `--arquivo`, `--debug`) e `datas.ler_data` ficam para as próximas funcionalidades.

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

**Algoritmo de `tempo_relativo`:** converte `dueAt` e `agora` para `FUSO`, compara as datas de calendário e escolhe o texto pela tabela de tempo relativo da seção 3 da spec. O grupo é deduzido do próprio prazo, com a mesma regra do passo 4, para não precisar de parâmetro extra.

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

Fora dessa lista, **nenhum arquivo** pode mudar. Em especial: `docs/prd.md`, `docs/design.md`, `docs/spec.md`, `docs/constituicao.md`, `.gitignore`, `.claude/settings.json` e tudo fora de `mariaclara-e-celso/`.

## 4. Estratégia de Testes

* Cada critério de aceite (CA) da spec vira pelo menos um teste, com o `agora` fixo em `2026-12-08 10:00` (UTC−3). Os testes citam o CA no nome (`test_ca02_...`).
* Os testes usam uma função auxiliar `entrega(id, curso, titulo, dia, hora=None, done=False)` dentro de `tests/test_agrupamento.py` para montar `Entrega` com `dueAt` no `FUSO` (sem horário = 23:59).
* Casos parametrizados com `pytest.mark.parametrize` para as bordas dos grupos e do tempo relativo.
* Testes das regras da seção 5 da spec: lista de entrada intacta, nenhuma entrega em dois grupos, "agora" em UTC dá o mesmo resultado que em UTC−3, "agora" sem fuso levanta `ValueError`.

## 5. Riscos e Pontos de Atenção

* **Prazo igual ao agora:** `dueAt == agora` cai em **Hoje** (não é "anterior"). Há teste explícito, porque `<` e `<=` trocados são o erro mais provável.
* **Atrasada de ontem às 23:59:** conta em **dias de calendário** (`1 dia`), não em horas (10 h). Há teste explícito (CA2).
* **Limite de 7 dias:** inclusivo. Testar o dia +7 (entra) e o dia +8 (não entra).
* **Viradas de mês, de ano e fevereiro** vêm da aritmética de `date`, mas ficam cobertas por CA9 e CA10 para impedir uma implementação manual de datas.
* **Atrasada há menos de 1 minuto:** a dupla decidiu o texto "venceu há menos de 1 minuto", que agora está na tabela de tempo relativo da spec, e o caso tem teste.

---

# Parte 2 — Plano Técnico: Usar o Organizador pelo Terminal

**Spec de Referência:** `docs/spec-002.md`
**Princípios:** `docs/constituicao.md`
**Decisões de arquitetura aplicadas:** `docs/design.md` (módulos, armazenamento e CLI) e `docs/prototipo/exemplos.md` (textos)

**Conferência com a constituição:**
1. *Toda regra tem teste:* cada CA da SPEC-002 vira teste com o número no nome (`test_ca26_...`, `test_ca_a2_...`).
2. *Cálculo sem relógio nem arquivo:* `formatar`, `ler_agora` e as conversões de `Entrega` são puras. Só `armazenamento.py` abre arquivos, e só `cli.py` lê o relógio e imprime. O teste de pureza da T11 continua valendo para `agrupamento.py`, `modelo.py` e `datas.py`.
3. *Horário da Bahia:* `--agora` é lido no `FUSO`. O relógio do computador é lido em UTC e convertido pela `agrupar` (CA-A2).
4. *Sem dependência nova:* só biblioteca padrão (`argparse`, `json`, `os`, `pathlib`, `re`, `traceback`).

## 1. Contexto Técnico e Decisões

* **Raiz do código:** a mesma da Parte 1 (`mariaclara-e-celso/projeto-final/`).
* **Relógio injetável:** `cli.main(argv, relogio)` recebe uma função que devolve o "agora". O padrão é `lambda: datetime.now(timezone.utc)`. Os testes passam um relógio fixo. É assim que o CA-A2 vira teste automático. Esta é a **única** chamada a `datetime.now` do projeto.
* **Erros de domínio:** ficam em `modelo.py`, porque todos os módulos já dependem dele (direção do `design.md`). Assim não é preciso criar um módulo novo.
  * `EntradaInvalida(mensagem)`: o texto já é o que a estudante lê.
  * `ArquivoIlegivel(caminho)`: levantada com `raise ... from erro_original`, para o `--debug` mostrar a causa.
* **Erro de uso:** `cli.py` usa uma subclasse de `ArgumentParser` que sobrescreve `error()`. Em vez de imprimir "usage:", ela levanta `ErroDeUso(mensagem)`. A `main` captura, imprime no stderr e devolve 2. Assim, os testes não precisam capturar `SystemExit`.
  * **Comando desconhecido (CA38):** o argparse avisa com `invalid choice: 'apagar'`. A `error()` extrai o nome com uma expressão regular e monta a mensagem do protótipo. Risco: o texto em inglês do argparse pode mudar entre versões do Python. Há um teste que cobre isso.
* **`--agora`:** `datas.ler_agora(texto)` exige exatamente `DD/MM/AAAA HH:MM`, por expressão regular, e valida a data com `datetime(...)`. Ela não usa `strptime`, que aceitaria `8/12/2026`. Um valor inválido levanta `EntradaInvalida` com a mensagem do CA41, e a CLI trata como erro de uso (código 2).
* **Formato do arquivo (`design.md`):** `{"versao": 1, "entregas": [...]}`, com `dueAt` em ISO 8601 com fuso (`"2026-12-12T23:59:00-03:00"`).
  * `modelo.de_dict(d)` e `modelo.para_dict(e)` fazem a conversão.
  * `armazenamento.ler(caminho)` devolve `[]` quando o arquivo não existe. Quando o JSON é inválido, a versão é desconhecida, falta um campo, um tipo está errado ou o `dueAt` não tem fuso, ela levanta `ArquivoIlegivel(caminho)` e não altera o arquivo.
* **Caminho padrão:** `Path(__file__).resolve().parent.parent / "prazos.json"`, como no `design.md`.
* **Saída:** a visão e as confirmações vão para o stdout. Os erros vão para o stderr, sem traceback, salvo com `--debug`.

## 2. Contrato Público

```python
# prazos/modelo.py (acréscimos)
class EntradaInvalida(Exception): ...          # .mensagem
class ArquivoIlegivel(Exception): ...          # .caminho
def de_dict(d: dict) -> Entrega: ...           # levanta ValueError, KeyError ou TypeError
def para_dict(e: Entrega) -> dict: ...

# prazos/datas.py (acréscimo)
def ler_agora(texto: str) -> datetime: ...     # no FUSO; levanta EntradaInvalida

# prazos/agrupamento.py (acréscimo)
def formatar(visao: Visao, agora: datetime) -> str: ...

# prazos/armazenamento.py (novo)
CAMINHO_PADRAO: Path
def ler(caminho: Path) -> list[Entrega]: ...   # levanta ArquivoIlegivel

# prazos/cli.py (novo)
def main(argv: list[str] | None = None, relogio=None) -> int: ...   # código de saída

# prazos/__main__.py (novo)
raise SystemExit(main())
```

**`formatar`:** com os três grupos vazios, devolve `"Nenhuma entrega pendente nos próximos 7 dias."`. Senão, devolve o resumo, uma linha em branco e cada grupo não vazio (título em maiúsculas e uma linha por entrega, com dois espaços no início), com uma linha em branco entre os grupos. A linha de cada entrega é `#id [Matéria] Título, DD/MM às HH:MM, <tempo_relativo>`. Em Hoje, ela é `#id [Matéria] Título, <tempo_relativo>`, que já começa com "até".

**Etapas B e C** (planejadas aqui, detalhadas nas tarefas quando a Etapa A fechar):
* `armazenamento.salvar(caminho, entregas)` com gravação atômica (`.tmp` + `os.replace`).
* `operacoes.concluir(entregas, id)`.
* `operacoes.registrar(entregas, campos, agora)`.
* `datas.ler_data` e `datas.ler_horario`, como no `design.md`.

## 3. Estrutura de Arquivos Afetados (Etapa A)

```text
prazos/
├── modelo.py              # [ALTERA] erros, de_dict e para_dict
├── datas.py               # [ALTERA] ler_agora
├── agrupamento.py         # [ALTERA] formatar
├── armazenamento.py       # [NOVO] CAMINHO_PADRAO e ler
├── cli.py                 # [NOVO] main, ParserEmPortugues e ErroDeUso
└── __main__.py            # [NOVO] chama cli.main
tests/
├── test_formatar.py       # [NOVO] CA26, CA14, CA-A1, CA-A3
├── test_datas.py          # [NOVO] ler_agora
├── test_armazenamento.py  # [NOVO] ler, inexistente, corrompido e formato inválido
├── test_cli.py            # [NOVO] CA39, CA-A2, CA41, CA35, CA42, CA38 parte A
└── test_roteiro.py        # [NOVO] o roteiro da demonstração contra o gabarito
demo/
└── roteiro.json           # [NOVO] entregas fictícias da jornada da SPEC-002
```

Os testes da Parte 1 não mudam.

## 4. Estratégia de Testes

* **Funções puras** (`formatar`, `ler_agora`, `de_dict`): comparação de texto ou de valor, com o `AGORA` da Parte 1.
* **Armazenamento:** arquivos temporários do pytest (`tmp_path`), cobrindo arquivo inexistente, JSON quebrado, versão desconhecida, campo faltando e ida e volta.
* **CLI:** `main([...], relogio=...)` com `capsys`, conferindo o stdout, o stderr e o código de saída. "Sem traceback" é conferido pela ausência de `Traceback` no stderr. "Arquivo não alterado" é conferido comparando os bytes do arquivo antes e depois.
* **Roteiro (objetivo O1 do PRD):** a saída esperada da demonstração é escrita à mão, como gabarito, **antes** de rodar o roteiro pela primeira vez.

## 5. Riscos e Pontos de Atenção

* **Acentos no terminal do Windows:** o PowerShell 5.1 pode mostrar "Física" com caracteres trocados, dependendo da página de código. Conferir no computador da apresentação, e não só nos testes.
* **Texto do argparse:** o CA38 depende do formato `invalid choice: '...'`. Se o Python da aula for outro, o teste mostra o problema na hora.
* **Python no PATH:** neste computador, `python` às vezes abre a Microsoft Store. O README precisa do comando que funciona.

## 6. Etapa B: Concluir

* **`armazenamento.salvar(caminho, entregas)`:** grava `{"versao": 1, "entregas": [...]}` em `<nome>.tmp`, na mesma pasta, com UTF-8, `ensure_ascii=False` e `indent=2`. Depois troca o arquivo com `os.replace`. Se a gravação falhar no meio, o arquivo original continua inteiro.
* **`operacoes.concluir(entregas, id) -> tuple[list[Entrega], Entrega]`:** é uma função pura e devolve uma lista nova (com `dataclasses.replace(e, done=True)`) e a entrega concluída. Um número inexistente (CA30) ou uma entrega já concluída (CA31) levantam `EntradaInvalida` com o texto do protótipo, e não `EntregaNaoEncontrada` como no `design.md`. Os dois casos são tratados igual pela CLI (mensagem e código 1), então uma exceção só basta.
* **Número da entrega:** o argparse recebe `type=int`. Um número que não é número vira erro de uso, com código 2 e sem traceback.
* **Argumento obrigatório que falta (CA38):** a `error()` reconhece `the following arguments are required: <nome>` e monta `Faltou informar <o que falta>. Exemplos no README.`. Os nomes são: `numero` → "o número da entrega", `materia` → "a matéria", `titulo` → "o título" e `data` → "a data".
* **Opções antes ou depois do comando** (encontrado na T18): `--arquivo`, `--agora`, `--debug` e `-h` ficam num parser-pai (`parents=`), usado pelo parser principal e pelos subcomandos, com `default=argparse.SUPPRESS`. Assim, uma opção vale onde quer que seja digitada, e a de um subcomando não apaga a digitada antes dele. A `main` completa os padrões depois de ler os argumentos.
* **Ajuda em português:** `add_help=False`, e o `-h` é declarado à mão com "mostra esta ajuda" (protótipo, seção 10). Os cabeçalhos do argparse continuam em inglês (`docs/design.md`).

## 7. Etapa C: Registrar

* **`datas.ler_data(texto, agora) -> date`:** aceita exatamente `DD/MM/AAAA` ou `DD/MM`, por expressão regular, com dois dígitos no dia e no mês, como o `--agora`.
  * **Sem ano:** vale o ano do "agora" (no horário da Bahia). Se `(mês, dia)` já passou neste ano, vale o ano seguinte. Hoje conta como "não passou".
  * O ano é escolhido **antes** de validar a data. Por isso, "29/02" em 2026 vira 29/02/2027, que não existe.
  * Os erros levantam `EntradaInvalida` com os textos do CA12 e do CA22.
* **`datas.ler_horario(texto | None) -> time`:** `None` vira 23:59. Aceita exatamente `HH:MM`, de 00:00 a 23:59. Um horário inválido levanta `EntradaInvalida` com o texto do CA23.
* **`JANELA_DIAS` muda para `datas.py`.** O aviso de "fora da janela" precisa dela, e `operacoes.py` não pode importar `agrupamento.py` (Parte 1, seção 1). `agrupamento.py` passa a importá-la de `datas.py`, e a regra continua existindo uma vez só.
* **`operacoes.registrar(entregas, materia, titulo, data, hora, agora) -> tuple[list[Entrega], Entrega, list[str]]`:** devolve a nova lista, a nova entrega e os avisos. É uma função pura. Os parâmetros são explícitos, no lugar do `campos` do `design.md`, porque são só quatro.
  * **Validação, nesta ordem:** matéria e título (com `strip()`, e em branco é recusado, CA13), depois a data e depois o horário. O primeiro erro interrompe.
  * **Duplicata:** uma entrega **pendente** com `chave_texto` igual na matéria e no título e o mesmo `dueAt` (CA24, CA36). As concluídas não contam (CA33).
  * **Número:** `max(id) + 1`, ou 1 se não há entregas (CA32, CA34).
  * **Avisos:** "Atenção: este prazo já passou." quando `dueAt < agora`. Quando a data passa de `hoje + JANELA_DIAS`, o aviso é "Vence daqui a N dias; aparecerá na visão a partir de DD/MM.", com N em dias de calendário e o dia de entrada igual a `data − JANELA_DIAS`. O ano aparece só se for diferente do ano do "agora".
* **Confirmação** (em `cli.py`): `Entrega registrada: #id [Matéria] Título, DD/MM às HH:MM`. A data ganha `/AAAA` quando o ano é diferente do ano do "agora" (protótipo, seção 5). Os avisos vêm um por linha, depois da confirmação.
* **CLI:** lê o arquivo, registra, grava com `salvar` e confirma. Um arquivo ilegível ou uma `EntradaInvalida` não gravam nada.
  * **CA40:** os testes trocam `armazenamento.CAMINHO_PADRAO` por um arquivo temporário (`monkeypatch`), para nunca tocar no `prazos.json` real.

## 8. Etapa D: Modo interativo

* **Reaproveitar o `main`:** cada linha do prompt vira uma chamada a `main(opções_de_abertura + palavras)`. Assim, `ver`, `concluir` e `registrar` têm, por construção, a mesma saída, as mesmas mensagens e a mesma gravação dos comandos avulsos (CA-I2), e nenhuma regra é duplicada. `ver` vira a lista vazia de palavras (a visão).
* **Opções de abertura:** `--arquivo`, `--agora` e `--debug` são remontadas a partir do que foi lido ao abrir o modo e repetidas em cada chamada. Sem `--agora`, cada comando lê o relógio na hora em que é digitado.
* **Separar as palavras:** `shlex.split` (biblioteca padrão), que respeita as aspas. Aspas sem fechar levantam `ValueError`, que vira a mensagem do CA-I6.
* **Comando desconhecido:** a primeira palavra é conferida antes de chamar o `main` (CA-I4). `interativo` dentro do prompt também é desconhecido, para não abrir um modo dentro do outro.
* **Entrada injetável:** `main(argv, relogio, entrada=input)`. Os testes passam uma função que devolve as linhas de uma lista e levanta `EOFError` no fim, como o `input` faz.
* **Encerrar (CA-I5):** `sair`, `EOFError` e `KeyboardInterrupt` encerram com código 0. Um `-h` digitado no prompt faz o argparse levantar `SystemExit`, que é capturado para o prompt continuar.
* **Tela de abertura:** uma constante de texto em `prazos/tela.py`, porque a aplicação não pode depender da pasta `demo/`. O `demo/abertura.txt` continua com o roteiro da apresentação.
* **Erros no prompt** saem na saída de erros, como fora dele. O código de saída de cada comando é ignorado; o do modo é sempre 0.
