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
| Requisitos, spec, design, plano e constituição | Prontos, em `projeto-final/docs/` |
| Protótipo navegável do painel | Pronto, com dados de exemplo em memória |
| Núcleo do back-end em Python | Pronto: regras, cálculo, reajuste, histórico e armazenamento em JSON, com 163 testes |
| API HTTP, autenticação, logs | Ainda não feitos |
| Ligação entre o protótipo e o back-end | Ainda não feita |

Entrega desta rodada: **18/12/2026**.

## Regras principais

- **Cálculo:**
  - o peso considerado é o maior entre o peso real e o peso cubado;
  - a faixa de peso vai de "acima de X até Y, inclusive": 1 kg cai na faixa
    de 0 a 1 kg;
  - se nenhuma modalidade cobre o CEP e o peso, a resposta é "Não entregamos
    nessa região".
- **Sobreposição:**
  - quando duas faixas se sobrepõem, vale a **cadastrada por último**;
  - editar valor, prazo ou data de uma faixa não muda qual faixa vale;
  - a tabela mostra a sobreposição na própria linha, com etiquetas.
- **Faixa igual a uma existente:** substitui a antiga, depois de um aviso com
  confirmação.
- **Agendamento:** uma mudança com data futura só vale a partir dessa data.
  Nada é editado nem apagado: cada mudança grava uma versão nova, com autor e
  data, e é daí que sai o histórico.
- **Reajuste em lote:**
  - atua numa modalidade por vez, com uma regra: percentual, valor em reais ou
    dias de prazo;
  - mostra uma prévia antes de gravar;
  - grava todas as faixas ou nenhuma, e é recusado se algum valor ou prazo
    ficar negativo.
- **Simulação:** usa o mesmo cálculo do pedido, para nunca dar um valor
  diferente do que será cobrado.

**Fora do escopo:**
- frete grátis;
- adicional por produto;
- integração com transportadoras por API;
- importação por planilha;
- painel de revisão de sobreposições.

## Estrutura

```
projeto-final/
├── docs/
│   ├── constitution.md   regras que valem acima de tudo: invariantes, stack, testes, governança
│   ├── prd.md            requisitos, critérios de aceite e perguntas em aberto
│   ├── spec.md           jornadas e critérios de sucesso (CS-x.y), sem decisões técnicas
│   ├── design.md         modelo de versões imutáveis e serviços
│   ├── plano.md          plano técnico (Python + JSON + pytest), variação A escolhida
│   ├── tarefas.md        tarefas T01 a T37, cada uma com o teste que falha antes
│   └── prototipo/        painel em HTML, CSS e JS puro
├── frete/                código: unidades, modelo, repositorio, vigencia, sobreposicao,
│                         calculo, cadastro, reajuste, historico, ceps, relogio
└── tests/                testes pytest, um por critério da spec
```

Ordem de leitura: `prd.md` → `spec.md` → `constitution.md` → `design.md` →
`plano.md` → `tarefas.md`.

## Como usar

O código só precisa do Python 3.10 ou superior, sem nenhuma dependência. Os
testes usam pytest. Todos os comandos rodam a partir de
`ana-e-livia/projeto-final/`.

### Rodar os testes

```bash
python3 -m venv .venv                     # só na primeira vez
.venv/bin/python -m pip install pytest    # só na primeira vez
.venv/bin/python -m pytest -q
```

A suíte também confere que todo critério `CS-x.y` da spec tem um teste.

### Usar o back-end em Python

Ainda não há API: as funções são chamadas diretamente. Os dados ficam em
`dados/frete.json`, que fica fora do git. A pasta e o arquivo são criados na
primeira escrita.

```python
from pathlib import Path
from frete.repositorio import Repositorio
from frete.relogio import Relogio
from frete.ceps import BaseCeps
from frete.cadastro import criar_modalidade, cadastrar
from frete.calculo import calcular

repo = Repositorio(Path("dados/frete.json"))
relogio = Relogio()
criar_modalidade(repo, "ECO", "Econômico", fator_cubagem=6000)
cadastrar(repo, relogio, "ECO", {
    "cep_ini": "01000-000", "cep_fim": "09999-999",
    "peso_ini": "0", "peso_fim": "1",
    "valor": "15,90", "prazo": "3", "data_inicio": "",
}, autor_id="ana")

ceps = BaseCeps.carregar(Path("tests/dados/ceps.json"))  # base de CEPs de exemplo
resultado = calcular(repo, ceps, "05500-000", 800, (10, 10, 10), data=relogio.agora())
# resultado.cotacoes[0]: Econômico, 1590 centavos, 3 dias úteis
```

Os números são todos inteiros: o peso vai em gramas, as dimensões em cm e os
valores em centavos.

### Abrir o protótipo

Abra `docs/prototipo/index.html` no navegador, ou sirva a pasta:

```bash
cd docs/prototipo && python3 -m http.server 8000
```

O protótipo não usa o back-end. Recarregar a página volta aos dados de
exemplo, e a data "de hoje" é fixa em 10/12/2026.

## Perguntas em aberto

Estão listadas no fim do [prd.md](projeto-final/docs/prd.md) e ainda dependem
das autoras. Entre elas:
- o fator de cubagem;
- quem pode alterar as tabelas e se há aprovação;
- se é possível cancelar um agendamento;
- como desfazer um reajuste em lote;
- por quanto tempo o histórico é guardado;
- de onde vem a base de CEPs real.
