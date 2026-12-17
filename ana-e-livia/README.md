# Calculadora de Fretes 🚚

Projeto final de Ana e Lívia no módulo **Especificar e Construir com IA**.

A loja hoje cobra um frete fixo único, e os valores diferentes são calculados à
mão numa planilha. Este projeto substitui isso por um frete calculado pela
**faixa de CEP de destino** e pela **faixa de peso** do pedido, com valor e
prazo por modalidade (por exemplo, Econômico e Expresso).

O lojista e a equipe de operações:
- cadastram as faixas pelo formulário do painel;
- agendam quando uma mudança passa a valer;
- reajustam várias faixas de uma vez, com prévia;
- simulam o frete em qualquer data;
- consultam quem mudou o quê.

## Situação

| Parte | Situação |
| --- | --- |
| Requisitos, spec, design, plano, constituição e revisão | Prontos, em `projeto-final/docs/` |
| Protótipo navegável do painel | Pronto, com dados de exemplo em memória |
| Núcleo do back-end em Python | Pronto: regras, cálculo, reajuste, histórico e armazenamento em JSON, com 155 testes |
| API HTTP, autenticação, logs | Ainda não feitos |
| Ligação entre o protótipo e o back-end | Ainda não feita |

Entrega desta rodada: **18/12/2026**.

## Como este README está organizado

Ele segue as quatro formas de documentação do [Diátaxis](https://diataxis.fr/):

| Forma | Para quê | Seção |
| --- | --- | --- |
| **Tutorial** | Aprender: do zero até calcular o primeiro frete | [1. Tutorial](#1-tutorial-seu-primeiro-frete) |
| **Guias** | Fazer uma tarefa específica | [2. Guias](#2-guias) |
| **Referência** | Consultar comandos, funções, formatos e mensagens | [3. Referência](#3-referência) |
| **Explicação** | Entender por que o projeto é assim | [4. Explicação](#4-explicação) |

---

## 1. Tutorial: seu primeiro frete

Neste tutorial você instala o projeto, roda os testes, cadastra uma faixa,
calcula um frete, agenda uma mudança de preço e vê tudo no histórico. Leva
cerca de dez minutos e não mexe em nenhum dado de verdade.

Você precisa do Python 3.10 ou mais recente.

### Passo 1: prepare o ambiente

Entre na pasta do projeto e crie um ambiente virtual com o pytest.

No Windows:

```powershell
cd ana-e-livia\projeto-final
python -m venv .venv
.venv\Scripts\python -m pip install pytest tzdata
```

No Linux ou no macOS:

```bash
cd ana-e-livia/projeto-final
python3 -m venv .venv
.venv/bin/python -m pip install pytest
```

### Passo 2: rode os testes

```powershell
.venv\Scripts\python -m pytest -q      # no Linux e no macOS: .venv/bin/python
```

O fim da saída deve ser `155 passed`. Se for, o projeto está funcionando.

### Passo 3: cadastre uma modalidade e uma faixa

Abra o Python do ambiente (`.venv\Scripts\python` ou `.venv/bin/python`),
ainda na pasta `projeto-final`, e cole:

```python
from datetime import datetime
from pathlib import Path
from tempfile import mkdtemp

from frete.cadastro import cadastrar, criar_modalidade, editar
from frete.calculo import calcular, simular
from frete.historico import listar
from frete.relogio import FUSO, Relogio
from frete.repositorio import Repositorio

repo = Repositorio(Path(mkdtemp()) / "frete.json")  # um arquivo temporário, só para o tutorial
relogio = Relogio()

criar_modalidade(repo, "ECO", "Econômico", fator_cubagem=6000)
resultado = cadastrar(repo, relogio, "ECO", {
    "cep_ini": "01000-000", "cep_fim": "09999-999",
    "peso_ini": "0", "peso_fim": "1",
    "valor": "15,90", "prazo": "3", "data_inicio": "",
}, autor_id="ana")
print(resultado.faixa.faixa_chave)
```

Você verá `f1`: é a identificação da faixa que acabou de cadastrar, de CEP
01000-000 a 09999-999, até 1 kg, por R$ 15,90 e 3 dias úteis.

### Passo 4: calcule o frete de um pedido

Um pedido de 800 g, numa caixa de 10 × 10 × 10 cm, para o CEP 05500-000:

```python
frete = calcular(repo, "05500-000", 800, (10, 10, 10), data=relogio.agora())
for c in frete.cotacoes:
    print(c.nome, c.valor_centavos, c.prazo_dias)
```

```
Econômico 1590 3
```

Os valores são inteiros: 1590 centavos são R$ 15,90. Agora um CEP que nenhuma
faixa cobre:

```python
print(calcular(repo, "35000-000", 800, (10, 10, 10), data=relogio.agora()).mensagem)
```

```
Não entregamos nessa região
```

### Passo 5: agende um aumento e confira pela simulação

Mude o valor para R$ 18,00 a partir de 01/01/2027 (use uma data futura):

```python
editar(repo, relogio, "f1", {"valor": "18,00", "prazo": "3", "data_inicio": "2027-01-01"}, autor_id="ana")

for rotulo, quando in [("hoje", relogio.agora()), ("em 01/01/2027", datetime(2027, 1, 1, tzinfo=FUSO))]:
    for d in simular(repo, "05500-000", 800, (10, 10, 10), data=quando).detalhes:
        print(rotulo, d.cotacao.valor_centavos, d.faixa_texto, d.peso_texto)
```

```
hoje 1590 01000-000 a 09999-999 · até 1 kg 0,8 kg (real)
em 01/01/2027 1800 01000-000 a 09999-999 · até 1 kg 0,8 kg (real)
```

O preço novo só vale a partir da data, e nenhum processo agendado foi
preciso para isso. A simulação mostra a faixa usada e o peso considerado.
Aqui o peso real (0,8 kg) é maior que o cubado.

### Passo 6: veja o histórico

```python
for e in listar(repo):
    print(e.operacao.value, e.autor_id, e.antes, e.depois, e.vigente_desde.date())
```

```
ALTERACAO ana (1590, 3) (1800, 3) 2027-01-01
CRIACAO ana None (1590, 3) <data de hoje>
```

Cada mudança é uma versão nova, com autor, valores anteriores e novos e data
de início. Nada foi editado nem apagado.

Pronto: você passou pelo cálculo, pelo agendamento, pela simulação e pelo
histórico. Os [guias](#2-guias) mostram as outras tarefas, e a
[explicação](#4-explicação) conta por que funciona assim.

---

## 2. Guias

Cada guia parte do princípio de que você está em `ana-e-livia/projeto-final/`,
com o ambiente do [tutorial, passo 1](#passo-1-prepare-o-ambiente) pronto.
Nos exemplos em Python, `repo` e `relogio` são criados como no
[passo 3](#passo-3-cadastre-uma-modalidade-e-uma-faixa).

### Rodar os testes

```powershell
.venv\Scripts\python -m pytest -q                         # a suíte inteira
.venv\Scripts\python -m pytest -q -k cs_5_7               # só os testes de um critério da spec
.venv\Scripts\python -m pytest -q tests\test_calculo.py   # só um arquivo
.venv\Scripts\python -m pytest -v                         # com o nome de cada teste
```

No Linux e no macOS, troque `.venv\Scripts\python` por `.venv/bin/python`. No
Windows, se os acentos saírem trocados, rode antes `$env:PYTHONUTF8=1`.

A suíte também confere que todo critério `CS-x.y` da spec tem um teste.

### Usar os dados de verdade

O tutorial grava num arquivo temporário. Para gravar nas tabelas do projeto,
use `dados/frete.json`, que fica fora do git:

```python
repo = Repositorio(Path("dados/frete.json"))
```

A pasta e o arquivo são criados na primeira escrita.

### Cadastrar uma faixa igual a uma existente

O cadastro tem duas etapas. Se já existe uma faixa com o mesmo CEP e o mesmo
peso, nada é gravado, e você recebe um aviso com a faixa atual:

```python
formulario = {
    "cep_ini": "01000-000", "cep_fim": "09999-999", "peso_ini": "0", "peso_fim": "1",
    "valor": "20,00", "prazo": "2", "data_inicio": "",
}
aviso = cadastrar(repo, relogio, "ECO", formulario, autor_id="ana")
print(type(aviso).__name__, aviso.valor_centavos)   # FaixaIgual e o valor atual
```

Para confirmar a substituição, chame de novo com o `seq` do aviso:

```python
cadastrar(repo, relogio, "ECO", formulario, autor_id="ana", confirma_substituicao=aviso.seq)
```

Se a faixa mudou entre o aviso e a confirmação, a chamada levanta `Conflito`
e nada é gravado. Gere o aviso de novo.

### Reajustar várias faixas de uma vez

Também tem duas etapas: prévia e aplicação. Por exemplo, +10% na faixa `f1`:

```python
from frete.reajuste import Regra, TipoRegra, aplicar, previsualizar

regra = Regra(TipoRegra.PERCENTUAL, 1000)          # 10% = 1000
previa = previsualizar(repo, relogio, "ECO", ["f1"], regra)
for item in previa.itens:
    print(item.valor_antes, "->", item.valor_depois)
print(previa.negativas)                            # faixas que ficariam negativas

aplicar(repo, relogio, "ECO", ["f1"], regra, autor_id="ana", marcador=previa.marcador)
```

- **Regras:** `PERCENTUAL` (em centésimos de ponto), `VALOR` (em centavos,
  somado) ou `PRAZO` (em dias úteis, somado). Use um número negativo para
  reduzir.
- **Agendar:** passe `data_inicio="2027-01-01"` às duas funções.
- **Recusas:** `aplicar` levanta `ReajusteNegativo` se algum valor ou prazo
  ficar negativo, e `Conflito` se a modalidade mudou depois da prévia. Nos
  dois casos, nada é gravado.

### Ver as sobreposições de uma modalidade

```python
from frete.sobreposicao import etiquetas_da_tabela

print(etiquetas_da_tabela(repo.carregar(), "ECO", relogio.agora()))
```

O resultado diz, para cada faixa que se sobrepõe a outra, se ela "Vale no
trecho em comum", está "Substituída em parte" ou "Substituída (sem efeito)".

### Filtrar o histórico

```python
listar(repo, modalidade="ECO")                         # por modalidade
listar(repo, cep_ini=5000000, cep_fim=5999999)         # faixas que cruzam 05000-000 a 05999-999
listar(repo, desde=datetime(2026, 12, 1, tzinfo=FUSO)) # a partir de uma data
```

Um reajuste em lote aparece como uma única `EntradaLote`, e as faixas
alteradas ficam em `itens`.

### Abrir o protótipo

Abra `docs/prototipo/index.html` no navegador, ou sirva a pasta:

```bash
cd docs/prototipo && python -m http.server 8000
```

E acesse `http://localhost:8000`. O protótipo não usa o back-end: recarregar
a página volta aos dados de exemplo, e a data "de hoje" é fixa em 10/12/2026.

### Mudar uma regra ou criar uma funcionalidade

Siga o princípio 5 da [constituição](projeto-final/docs/constitution.md), nesta
ordem:
1. [prd.md](projeto-final/docs/prd.md);
2. [spec.md](projeto-final/docs/spec.md);
3. [design.md](projeto-final/docs/design.md);
4. uma tarefa nova no [tarefas.md](projeto-final/docs/tarefas.md);
5. o código, com o teste escrito e visto falhando antes.

Se a regra aparece na tela, atualize também o protótipo e a tabela "Onde ver
no protótipo" do PRD.

---

## 3. Referência

### Comandos

Todos rodam a partir de `ana-e-livia/projeto-final/`.

| Para | Windows | Linux e macOS |
| --- | --- | --- |
| Criar o ambiente | `python -m venv .venv` | `python3 -m venv .venv` |
| Instalar as dependências | `.venv\Scripts\python -m pip install pytest tzdata` | `.venv/bin/python -m pip install pytest` |
| Rodar os testes | `.venv\Scripts\python -m pytest -q` | `.venv/bin/python -m pytest -q` |
| Servir o protótipo | `cd docs\prototipo; python -m http.server 8000` | `cd docs/prototipo && python3 -m http.server 8000` |

### Estrutura

```
projeto-final/
├── pyproject.toml        configuração do pytest; sem dependências
├── docs/
│   ├── constitution.md   cinco princípios que valem acima dos outros documentos
│   ├── prd.md            requisitos, critérios de aceite, decisões e perguntas em aberto
│   ├── spec.md           jornadas e critérios de sucesso (CS-x.y), sem decisões técnicas
│   ├── design.md         modelo de versões imutáveis e serviços
│   ├── plano.md          plano técnico, variação A escolhida, decisões registradas
│   ├── tarefas.md        tarefas T01 a T41, cada uma com o teste que falha antes
│   ├── revisao.md        decisões em que discordamos do agente e evidência dos testes
│   └── prototipo/        painel em HTML, CSS e JS puro
├── frete/                código: um módulo por assunto
├── dados/                frete.json e frete.lock, criados na primeira escrita, fora do git
└── tests/                testes pytest, um por critério da spec
```

Ordem de leitura dos documentos: `prd.md` → `spec.md` → `constitution.md` →
`design.md` → `plano.md` → `tarefas.md` → `revisao.md`.

### Funções públicas

| Módulo | Função | O que faz |
| --- | --- | --- |
| `cadastro` | `criar_modalidade(repo, id, nome, fator_cubagem, ativa=True)` | Cria uma modalidade. O fator de cubagem é obrigatório |
| `cadastro` | `cadastrar(repo, relogio, modalidade, formulario, autor_id, confirma_substituicao=None)` | Cadastra uma faixa. Devolve `ResultadoCadastro` (faixa, sobrepostas, sem_efeito) ou `FaixaIgual` |
| `cadastro` | `editar(repo, relogio, faixa_chave, formulario, autor_id)` | Muda valor, prazo e vigência. O formulário tem `valor`, `prazo` e `data_inicio` |
| `calculo` | `calcular(repo, cep, peso_real_g, dimensoes_cm, data)` | Frete por modalidade. Devolve `ResultadoCalculo` (cotacoes, mensagem) |
| `calculo` | `simular(repo, cep, peso_real_g, dimensoes_cm, data)` | O mesmo cálculo, com a faixa e o peso usados. Devolve `ResultadoSimulacao` (detalhes, mensagem) |
| `reajuste` | `previsualizar(repo, relogio, modalidade, faixa_chaves, regra, data_inicio="")` | Prévia do reajuste, sem gravar. Devolve `Previa` (itens, negativas, marcador) |
| `reajuste` | `aplicar(repo, relogio, modalidade, faixa_chaves, regra, autor_id, marcador, data_inicio="")` | Grava o reajuste inteiro ou nada |
| `historico` | `listar(repo, modalidade=None, cep_ini=None, cep_fim=None, desde=None, ate=None)` | Histórico, do mais recente ao mais antigo |
| `sobreposicao` | `etiquetas_da_tabela(estado, modalidade, data)` | Etiquetas de sobreposição de cada faixa |
| `repositorio` | `Repositorio(caminho)` | O arquivo JSON. `carregar()` lê, `transacao()` grava com lock |
| `relogio` | `Relogio()` e `RelogioFixo(momento)` | O "agora" real e um fixo, para testes |

### Formatos

| Dado | No formulário (texto) | No código e no arquivo (inteiro) |
| --- | --- | --- |
| CEP | `01000-000` ou `01000000` | `1000000` |
| Peso | em kg: `1`, `1,0` ou `0,5` | em gramas: `1000`, `500` |
| Valor | `15,90` | em centavos: `1590` |
| Prazo | `3` | em dias úteis: `3` |
| Percentual do reajuste | (não há formulário) | em centésimos de ponto: 10% = `1000` |
| Data de início | `2027-01-01`, ou vazio para "agora" | `datetime` no fuso `America/Sao_Paulo` |

- Uma faixa de peso vai de "acima de X até Y, inclusive". Uma faixa de CEP
  inclui os dois limites.
- O peso cubado é `c × l × a / fator`, em kg, arredondado para cima ao
  grama. O peso considerado é o maior entre o real e o cubado.
- No reajuste percentual, o resultado é arredondado para o centavo, e meio
  centavo arredonda para cima.

### Mensagens e erros

| Situação | O que acontece |
| --- | --- |
| Nenhuma modalidade cobre o CEP e o peso | `mensagem` = "Não entregamos nessa região" |
| CEP com formato inválido no cálculo | `ErroValidacao` no campo `cep`: "Informe um CEP válido." |
| Campo errado no formulário de faixa | `FormularioInvalido`, com uma mensagem por campo |
| Faixa igual a uma existente | `cadastrar` devolve `FaixaIgual`, sem gravar |
| A faixa ou a modalidade mudou entre o aviso e a confirmação | `Conflito`, sem gravar |
| Reajuste com valor ou prazo negativo | `ReajusteNegativo`, sem gravar |
| Arquivo gravado com outra versão de esquema | `EsquemaDesconhecido` |

### Arquivo `dados/frete.json`

```json
{
  "versao_esquema": 1,
  "proximo_seq": 2,
  "modalidades": [
    {"id": "ECO", "nome": "Econômico", "fator_cubagem": 6000, "ativa": true}
  ],
  "versoes": [
    {"seq": 1, "faixa_chave": "f1", "modalidade": "ECO",
     "cep_ini": 1000000, "cep_fim": 9999999, "peso_ini_g": 0, "peso_fim_g": 1000,
     "valor_centavos": 1590, "prazo_dias": 3,
     "vigente_desde": "2026-12-10T09:00:00-03:00",
     "registrado_em": "2026-12-10T09:00:00-03:00",
     "prioridade": 1, "excluida": false, "operacao": "CRIACAO",
     "autor_id": "ana", "lote_id": null}
  ],
  "lotes": []
}
```

Os campos estão descritos no [design.md](projeto-final/docs/design.md).

---

## 4. Explicação

### Por que versões imutáveis

O arquivo guarda uma lista de versões, e nenhuma é editada. Toda mudança
acrescenta uma versão nova. A faixa que vale numa data D é, para cada faixa,
a versão mais recente com início até D.

Essa única regra resolve três coisas da spec: o agendamento (uma versão
futura ainda não vale), a simulação em data futura (basta passar a data) e o
histórico (são as próprias versões). Por isso escolhemos esta variação, a A
do [plano](projeto-final/docs/plano.md). A variação B, com estado atual e
log de eventos, deixaria o arquivo mais legível, mas o histórico dependeria
de cada operação lembrar de registrar o evento. A comparação completa está
no plano.

### Por que "vale a cadastrada por último"

Quando duas faixas se sobrepõem, vale a cadastrada por último. A regra
original era "cadastrada **ou alterada** por último". Com ela, só mudar o
preço de uma faixa ampla a fazia passar por cima de uma faixa específica
cadastrada depois, sem que ninguém mexesse nesta. Agora, editar ou reajustar
nunca muda qual faixa vale. O que decide é o cadastro, que já vem com o aviso
de sobreposição. A decisão está no [PRD](projeto-final/docs/prd.md), em
"Decisões".

### Por que JSON e só a biblioteca padrão

O volume esperado, alguns milhares de faixas, cabe em memória, e um arquivo
não exige instalar nem operar nada além do Python. As escritas são
serializadas por um lock, e cada uma é gravada de forma atômica: se algo
falha, o arquivo fica como estava.

Os limites:
- o lock só vale para processos da mesma máquina;
- mais de um servidor exige trocar o armazenamento.

A única dependência fora da biblioteca padrão é o `tzdata`, só no Windows,
porque o Windows não tem a base de fusos que o `zoneinfo` usa.

### Por que o CEP só tem o formato validado

Saber se um CEP existe exigiria uma base de CEPs, e ninguém definiu de onde
ela viria nem quem a manteria. Um CEP com formato válido que não existe não
é cobrado errado: como nenhuma faixa o cobre, ele recebe "Não entregamos
nessa região".

### Onde estão as outras decisões

- **[plano.md](projeto-final/docs/plano.md), "Decisões registradas":** as
  decisões técnicas, por exemplo o lock portável e o `tzdata`.
- **[revisao.md](projeto-final/docs/revisao.md):** o que rejeitamos e
  corrigimos do agente, e a evidência de que os testes protegem as regras.

### Fora do escopo

- frete grátis;
- adicional por produto;
- integração com transportadoras por API;
- importação por planilha;
- painel de revisão de sobreposições.

### Perguntas em aberto

Estão listadas no fim do [prd.md](projeto-final/docs/prd.md) e ainda dependem
das autoras. Entre elas:
- o fator de cubagem;
- quem pode alterar as tabelas e se há aprovação;
- se é possível cancelar um agendamento;
- como desfazer um reajuste em lote;
- por quanto tempo o histórico é guardado.
