# Design: Organizador de Prazos da Faculdade

> **Status:** versão 1 (10/12/2026). Os requisitos estão em `projeto-final/docs/prd.md`, e este documento só diz **como** construir.

## Contexto e escopo

O PRD define três operações: registrar, ver e concluir entregas. Elas usam um arquivo local, e a aplicação precisa rodar em qualquer computador com Python 3.10 ou mais novo, sem instalar nada. Este documento decide três coisas: a interface, o armazenamento e como dividir o código para que as regras de prazo sejam testáveis com um "agora" fixo, tanto no pytest quanto no roteiro da demonstração.

## Objetivos

- **Regras de prazo testáveis sem relógio e sem disco.** Agrupar, ordenar, montar o resumo e escrever o tempo relativo são funções puras.
- **Zero dependências em tempo de execução:** só a biblioteca padrão. O pytest e o ruff entram só no desenvolvimento.
- **Demonstração reproduzível.** Dá para fixar o "agora" e escolher o arquivo pela linha de comando, sem mexer no código.
- **O arquivo nunca fica pela metade.** Uma falha ao salvar não corrompe as entregas que já estavam guardadas.

## Não objetivos

- Dois processos gravando o mesmo arquivo ao mesmo tempo. Não há trava, e vale a última gravação.
- Migração de formato do arquivo. O campo `versao` existe só para permitir uma migração no futuro.
- Desempenho com milhares de entregas. Tudo é carregado na memória e filtrado ali, porque um semestre tem dezenas de entregas.
- Empacotamento com `pip install` ou executável. A aplicação roda com `python -m prazos`.
- Interface em outro idioma além do português.

## Design

### Módulos

O pacote fica na raiz do projeto, e não em `src/`. Assim, `python -m prazos` funciona a partir da raiz sem `pip install`, o que ajuda o O3. O pytest acha o pacote com `pythonpath = ["."]` em `[tool.pytest.ini_options]` no `pyproject.toml`.

```
prazos.json        dados locais (no .gitignore)
prazos/
  modelo.py        Entrega (dataclass) e conversão de e para dict
  datas.py         fuso UTC−3, leitura de data e horário, regra do ano
  agrupamento.py   funções puras: agrupar, resumo, tempo relativo, formatação
  operacoes.py     funções puras: registrar e concluir sobre uma lista
  armazenamento.py ler e salvar o JSON
  cli.py           argparse; a única parte que lê o relógio e imprime
  __main__.py      chama cli.main()
```

As dependências vão em uma direção só: `cli` → `operacoes` e `agrupamento` → `modelo` e `datas`. O `armazenamento` só depende de `modelo`. Nenhuma função pura importa `datetime.now`, `print` ou `open`.

### Modelo

```python
@dataclass(frozen=True)
class Entrega:
    id: int                # sequencial, nunca reaproveitado
    title: str
    dueAt: datetime        # com fuso UTC−3; entrega sem horário guarda 23:59
    courseName: str
    type: str | None       # sempre None nesta versão (compatibilidade com o ufba.app)
    url: str | None        # sempre None nesta versão (compatibilidade com o ufba.app)
    done: bool = False     # concluída (H3)
```

- **Nomes dos campos:** os mesmos no código e no JSON, para não precisar de uma camada de conversão. Se as regras de nomes (N) do ruff forem ativadas, desligar `N815` em `modelo.py`.
- **`type` e `url`:** existem para o arquivo ser compatível com o ufba.app. Nesta versão são sempre `None`: nenhum comando os preenche, e eles não entram na visão nem na comparação de duplicatas.
- **`done`:** é o único campo além da lista pedida. Sem ele não existe "concluir".
- **Fuso:** `timezone(timedelta(hours=-3))`, um deslocamento fixo. `zoneinfo` foi descartado porque, no Windows, ele precisa do pacote `tzdata`, e isso quebraria a regra de zero dependências.
- **Próximo id:** 1 se não há entregas (CA34). Senão, `max(id) + 1`. Como nada é apagado, nenhum id é reaproveitado.

### Funções puras centrais

```python
agrupar(entregas: list[Entrega], agora: datetime) -> Visao
    # Visao: atrasadas, hoje, proximos (listas já ordenadas) e resumo (str)
tempo_relativo(entrega: Entrega, agora: datetime) -> str
formatar(visao: Visao, agora: datetime) -> str

ler_data(texto: str, agora: datetime) -> date            # levanta EntradaInvalida
ler_horario(texto: str | None) -> time                   # levanta EntradaInvalida; None vira 23:59
registrar(entregas, campos, agora) -> tuple[list[Entrega], Entrega, list[str]]  # nova lista, nova entrega, avisos
concluir(entregas, id) -> tuple[list[Entrega], Entrega]
```

- **Sem mutação:** as funções recebem a lista e devolvem uma lista nova.
- **Erros:** um erro de regra vira `EntradaInvalida(campo, mensagem)` ou `EntregaNaoEncontrada`, e o texto da mensagem já é o que a usuária vai ler.
- **Ordem dentro do grupo:** a chave é `(dueAt, chave_texto(courseName))`.
- **Normalização:** `chave_texto` serve à ordenação e às duplicatas. Ela aplica NFKD, tira as marcas de acento, faz `casefold()` e `strip()`.

### Armazenamento

- **Onde:** `prazos.json` na raiz do projeto, que já está no `.gitignore`. O caminho exato é `Path(__file__).resolve().parent.parent / "prazos.json"`, ou seja, duas pastas acima de `armazenamento.py` (`prazos/` → raiz). Ele não depende da pasta atual, então rodar a aplicação de outra pasta não cria um segundo arquivo. Se o pacote mudar de lugar, essa linha muda junto, e um teste confere que o caminho termina na raiz.
- **Formato:** `{"versao": 1, "entregas": [...]}`, com `dueAt` em ISO 8601 com fuso (`"2026-12-12T23:59:00-03:00"`).
- **Leitura:** se o arquivo não existe, a lista é vazia. Se o JSON é inválido, o formato é desconhecido ou falta um campo, levanta `ArquivoIlegivel(caminho)` e não grava nada.
- **Gravação atômica:** grava em `prazos.json.tmp` e depois chama `os.replace`.

### Interface de linha de comando

```
python -m prazos                       # ver (comando padrão)
python -m prazos registrar "Cálculo II" "Lista 3" 12/12 [--hora 23:59]
python -m prazos concluir 3
opções globais (H5 do PRD): --arquivo CAMINHO   --agora "08/12/2026 10:00"   --debug
```

- **O que `cli.main(argv)` faz:** lê o arquivo, chama uma função pura, salva se algo mudou e imprime o resultado.
- **Erros:** `cli.main` captura as exceções de domínio e de arquivo, imprime a mensagem e sai com código 1.
- **Erros de uso (CA38):** o argparse, por padrão, imprime "usage: … error: …" em inglês. `cli.py` usa uma subclasse de `ArgumentParser` que sobrescreve `error()` para imprimir uma mensagem em português ("Faltou informar a data. Exemplos no README.") e sair com código 2. Limitação conhecida: a ajuda (`-h`) continua com cabeçalhos do argparse em inglês ("usage:", "options:"). As descrições das opções ficam em português.
- **`--debug`:** mostra o traceback. Sem essa opção, ele nunca aparece.
- **Roteiro da demonstração:** usa `--agora` e `--arquivo` com um arquivo próprio, sem tocar no `prazos.json` real.

### Testes

- **Funções puras:** cada critério de aceite do PRD vira um teste das funções puras, com `agora` fixo.
- **Armazenamento:** é testado com `tmp_path`, cobrindo arquivo inexistente, corrompido, ida e volta, e um `.tmp` que sobrou de uma gravação interrompida.
- **Interface:** alguns testes chamam `cli.main([...])` e leem a saída com `capsys`, para conferir os códigos de saída e que não aparece traceback.

## Alternativas consideradas

### Interface: linha de comando (argparse) × janela (Tkinter)

| | argparse (**escolhida**) | Tkinter |
|---|---|---|
| Prós | Cada comando é uma linha, então dá para registrar em menos de 30 s (O2) e copiar o comando do README. Testa com `capsys`, sem tela. `--agora` e `--arquivo` saem de graça para o roteiro. Pouco código. | Mais amigável para quem nunca usou um terminal. Concluir pode ser um botão ao lado da entrega. Fica bem numa apresentação. |
| Contras | Quem nunca usou terminal precisa do README. Matéria com espaço exige aspas. | No Linux, às vezes o Tk vem num pacote separado (`python3-tk`), o que ameaça o O3. Testar a janela é difícil, e a camada não testada cresce. Leva mais tempo de construção, num prazo curto (18/12). |

Como a lógica é pura, uma janela Tkinter pode ser acrescentada depois por cima das mesmas funções, sem mudar as regras.

### Armazenamento: JSON × SQLite

| | JSON (**escolhido**) | SQLite (`sqlite3`, também da biblioteca padrão) |
|---|---|---|
| Prós | Dá para ler e corrigir à mão, e é fácil mostrar na demonstração. Montar um arquivo de roteiro é só escrever um texto. Carregar tudo na memória combina com as funções puras. | Transações e integridade garantidas pelo banco. Ids com `AUTOINCREMENT`. Consultas por data, se o volume crescer. |
| Contras | A gravação atômica é por nossa conta (`os.replace`). Não há concorrência nem consultas. O arquivo inteiro é regravado a cada mudança. | Arquivo binário: não dá para ler nem consertar num editor. Exige esquema e criação de tabela. Converter linha em `Entrega` e as datas com fuso dá trabalho (o SQLite não tem tipo de data). Para dezenas de registros, é complexidade sem ganho. |

## Preocupações transversais

**Segurança.** A aplicação não usa rede, `eval`, `pickle` nem shell. O arquivo é lido só com `json.load`, e cada campo é validado ao virar `Entrega`, de modo que um arquivo adulterado resulta em `ArquivoIlegivel`, nunca em execução de código. `type` e `url` existem só no formato do arquivo e ficam sempre vazios nesta versão, então nenhum link é exibido, aberto ou seguido. A gravação atômica protege contra uma interrupção no meio da escrita.

**Privacidade.** Os dados ficam só no computador de quem usa. O `prazos.json` está no `.gitignore`, para que os prazos reais da dupla não acabem num commit. O roteiro da demonstração usa um arquivo com dados fictícios, por exemplo `demo/roteiro.json`. Não há telemetria, conta nem sincronização.

**Observabilidade.** Por ser uma ferramenta local de uso pessoal, não há logs persistentes. O que se observa é:
- os **códigos de saída** (0 deu certo, 1 erro de entrada ou de arquivo, 2 erro de uso);
- as **mensagens de erro**, sempre com o campo ou o caminho envolvido;
- o **`--debug`**, que mostra o traceback para quem está desenvolvendo;
- o **próprio `prazos.json`**, legível, que é a ferramenta de diagnóstico do estado.
