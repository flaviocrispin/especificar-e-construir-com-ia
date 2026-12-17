# FechaTurno

Miniaplicação web para quem trabalha com entregas ou transporte por aplicativo, de moto ou de carro. No fim do turno, você informa quanto ganhou, o km do painel e o horário, e vê **quanto sobrou de verdade**: o ganho menos o combustível e o desgaste do veículo, quanto rendeu cada km e cada hora, e se isso atingiu o mínimo e a meta que você escolheu.

Laboratório do Módulo 2, "Especificar e construir com IA" (Ada / DiverseDev, 2026), feito em dupla por Franciele (front-end) e Gustavo (back-end).

> Rascunho do README: Franciele, 16/12/2026. Revisão: Gustavo, 17/12/2026.

Este README segue o formato Diátaxis:

| Seção | Para quem |
|---|---|
| [Tutorial](#tutorial-do-zero-ao-primeiro-turno) | Para quem nunca rodou o app |
| [Guias práticos](#guias-práticos) | Para quem já roda e quer fazer uma tarefa específica |
| [Referência](#referência) | Para consulta: pastas, fórmulas e comandos |
| [Explicação](#explicação-por-que-é-assim) | Para entender o porquê das escolhas |

---

## Tutorial: do zero ao primeiro turno

Em cerca de 10 minutos você instala o app, configura uma moto e fecha um turno que termina com **R$ 144,00** de sobra. É a jornada J2 da [spec](docs/spec.md).

**Você precisa de:** Python 3 (testado com o 3.14) e Git. Os comandos abaixo são do PowerShell, no Windows; no macOS e no Linux, troque `.venv\Scripts\python` por `.venv/bin/python`.

### 1. Baixar o projeto

```
git clone --branch aluno/gustavo-e-franciele https://github.com/flaviocrispin/especificar-e-construir-com-ia.git
cd especificar-e-construir-com-ia\gustavo-e-franciele\projeto-final
```

Todos os comandos daqui para a frente são rodados nesta pasta.

### 2. Instalar

```
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
```

Isso cria um ambiente isolado na pasta `.venv` e instala as duas dependências do projeto: Flask e pytest.

### 3. Conferir que tudo funciona

```
.venv\Scripts\python -m pytest -q
```

Leva cerca de 2 minutos, porque cada teste de conta gera um hash de senha. No fim, deve aparecer uma linha como `522 passed`, sem nenhum `failed` (522 em 17/12/2026; o número cresce quando entram testes novos).

### 4. Subir o app

```
$env:SECRET_KEY = "qualquer-texto-longo"
.venv\Scripts\python -m fechaturno.app
```

O terminal mostra `Running on http://127.0.0.1:5000`. Deixe-o aberto e abra esse endereço no navegador. Para ver como no celular, use o modo celular do DevTools (F12).

### 5. Criar a conta e configurar a moto (jornada J1)

1. Toque em **Criar conta**. Preencha seu nome, e-mail e uma senha de pelo menos 8 caracteres, escolha **moto** e crie a conta.
2. Você cai no **Perfil**, uma lista com uma linha para cada parte. Toque em cada linha, preencha e toque em **Salvar**:
   - **Combustível:** consumo **40** km/l e preço **6,00**. Não sabe o consumo do seu veículo? Abra "Não sei quanto meu veículo faz por litro", na mesma tela;
   - **Seus aplicativos:** marque **iFood** e **99Food**;
   - **Suas metas:** mínimo por km **1,30** e meta por hora **25,00** (a meta da semana é opcional).
3. Abra a aba **Manutenção**. A lista que aparece é um exemplo, com uma linha por item. Deixe só estes dois:
   - **Óleo e filtro:** já vem com **120,00** a cada **1000** km;
   - **Relação:** toque nela, troque para **300,00** a cada **10000** km e salve.

   Depois toque em cada um dos outros itens e em **Remover este item**. A manutenção passa a custar R$ 15,00 a cada 100 km. A lista de exemplo só entra na conta dos turnos depois que você salva um item ou toca em **Usar esta lista**.

### 6. Fechar o turno da noite (jornada J2)

Na aba **Fechar turno**:

1. A data de hoje já vem preenchida. Toque em **Janta**: início e fim viram 18:00 e 23:00.
2. Nas linhas dos aplicativos, preencha **iFood**, R$ **120,00** em **14** corridas, e **99Food**, R$ **60,00** em **6** corridas.
3. Km no começo: **12000**. Km no fim: **12120**.
4. Toque em **Fechar turno**.

### 7. Ler o resultado

Você deve ver:

- **R$ 144,00** que sobraram: R$ 180,00 − R$ 18,00 de combustível − R$ 18,00 de manutenção;
- 120 km rodados em 5h;
- R$/km líquido **R$ 1,20**, **abaixo** do mínimo de R$ 1,30;
- R$/hora líquido **R$ 28,80**, que **atingiu** a meta de R$ 25,00;
- por aplicativo: iFood R$ 8,57 por corrida (67% do ganho) e 99Food R$ 10,00 por corrida (33%).

Pronto: o turno está salvo na aba **Histórico**. Para desligar o app, aperte `Ctrl+C` no terminal.

---

## Guias práticos

Todos os comandos rodam na pasta `gustavo-e-franciele\projeto-final`, com o ambiente do tutorial já instalado.

### Rodar os testes

| Para rodar… | Comando |
|---|---|
| Tudo | `.venv\Scripts\python -m pytest -q` |
| Um arquivo | `.venv\Scripts\python -m pytest -q tests/test_fechar_turno.py` |
| Testes cujo nome contém uma palavra | `.venv\Scripts\python -m pytest -q -k manutencao` |

Os testes usam um banco em memória e nunca mexem no seu `fechaturno.db`.

### Resolver "Defina a variável de ambiente SECRET_KEY"

O app não sobe sem uma chave para a sessão. Defina-a no mesmo terminal, antes de subir o app:

- PowerShell: `$env:SECRET_KEY = "qualquer-texto-longo"`
- macOS e Linux: `export SECRET_KEY="qualquer-texto-longo"`

A variável vale só para aquele terminal. **Nunca** escreva a chave no código nem a coloque no Git.

### Começar do zero (apagar todos os dados)

Os dados ficam no arquivo `fechaturno.db`, criado na pasta onde o app roda. Com o app desligado:

```
Remove-Item fechaturno.db
```

Na próxima vez que o app subir, ele cria um banco vazio.

### Descobrir o consumo do seu veículo

No **Perfil**, toque em **Combustível** e abra "Não sei quanto meu veículo faz por litro". O guia mostra os passos, com desenho e com exemplo de moto ou de carro:
1. encher o tanque e zerar o hodômetro parcial (trip);
2. rodar até precisar abastecer;
3. encher de novo no mesmo posto;
4. dividir os km pelos litros.

### Ajustar a manutenção

Na aba **Manutenção**:
- **Para editar um item,** toque nele, informe quanto custa a troca (peça e mão de obra) e a cada quantos km ela é feita e toque em **Salvar**. A marca da peça é opcional e não entra na conta.
- **Para mudar a lista,** use **Adicionar item**, ou abra um item e toque em **Remover este item**.
- **Para aplicar a lista de exemplo como está,** toque em **Usar esta lista**.

O custo de cada item aparece "a cada 100 km". Turnos já fechados continuam com a manutenção da época.

### Informar o ganho de um turno

- **Por aplicativo:** marque em **Perfil → Seus aplicativos** os aplicativos em que você trabalha. Eles aparecem em linhas prontas na tela de fechar turno, e a soma vira o ganho.
- **Só o total:** na tela de fechar turno, abra "Prefere informar só o total do turno?".

Para comparar os aplicativos em todos os turnos, abra **Histórico → Aplicativos**.

### Mudar os horários dos turnos do dia

Em **Perfil → Seus turnos**, troque os horários de manhã, almoço, janta e madrugada. Os botões da tela de fechar turno passam a usar os novos horários.

### Lançar corridas uma a uma (opcional)

No resultado do turno, abra "Corridas uma a uma" e informe o valor e o km de cada corrida. Cada uma mostra quanto sobrou e se ficou abaixo do mínimo. Se a soma das corridas não bater com o turno, aparece um aviso, e não um erro.

### Abrir o app no celular

Siga a preparação do [teste de clique](docs/teste-de-clique.md#preparação-antes-de-chamar-o-participante): o app sobe na rede local, com um banco separado.

---

## Referência

### Pastas

```
projeto-final/
├── fechaturno/
│   ├── app.py           rotas, sessão e filtros de tela (front-end)
│   ├── validacao.py     converte e valida o que vem do formulário
│   ├── calculos.py      combustível, líquido, R$/km, R$/hora e vereditos (funções puras)
│   ├── manutencao.py    custo por km dos itens e listas prontas de moto e carro
│   ├── aplicativos.py   ganho por aplicativo e comparação entre eles
│   ├── contas.py        criar conta e entrar (senha só como hash)
│   ├── repositorio.py   banco SQLite, sempre filtrado por usuário
│   ├── templates/       páginas HTML (Jinja)
│   └── static/          estilo.css, fontes e o JavaScript opcional
├── tests/               pytest: um arquivo por assunto
├── docs/                PRD, design, spec, plano, revisão e protótipo
├── requirements.txt     Flask e pytest, com as versões fixadas
└── pytest.ini
```

### Fórmulas

Do [PRD](docs/prd.md), premissas 3 a 5:

| Valor | Fórmula | Exemplo do tutorial |
|---|---|---|
| Km rodados | km no fim − km no começo | 12.120 − 12.000 = 120 km |
| Combustível | km ÷ consumo × preço do litro | 120 ÷ 40 × R$ 6,00 = R$ 18,00 |
| Manutenção por km | soma de (custo da troca ÷ km entre trocas) dos itens salvos | R$ 0,12 + R$ 0,03 = R$ 0,15 |
| Manutenção do turno | km × manutenção por km | 120 × R$ 0,15 = R$ 18,00 |
| Líquido | ganho − combustível − manutenção | R$ 180,00 − R$ 18,00 − R$ 18,00 = R$ 144,00 |
| R$/km e R$/hora | valor ÷ km e valor ÷ horas, bruto e líquido | R$ 144,00 ÷ 120 = R$ 1,20; R$ 144,00 ÷ 5 = R$ 28,80 |
| Veredito | líquido ≥ mínimo (ou meta): "atingiu"; senão, "abaixo"; sem mínimo ou meta, não aparece | R$ 28,80 ≥ R$ 25,00: atingiu |

Outras regras:
- **Arredondamento:** 2 casas, com meio centavo para cima, só no resultado.
- **Data:** o turno fica no dia em que começou. Se o fim for menor que o início, o turno passou da meia-noite.

### Comandos

| Para… | Comando |
|---|---|
| Instalar | `.venv\Scripts\python -m pip install -r requirements.txt` |
| Testar | `.venv\Scripts\python -m pytest -q` |
| Subir o app | `$env:SECRET_KEY = "..."` e `.venv\Scripts\python -m fechaturno.app` (porta 5000) |
| Apagar os dados | `Remove-Item fechaturno.db`, com o app desligado |

### Documentos

| Documento | O que tem |
|---|---|
| [`docs/prd.md`](docs/prd.md) | Histórias e critérios de aceite (CA) |
| [`docs/design.md`](docs/design.md) | Arquitetura, dados, segurança e alternativas consideradas |
| [`docs/spec.md`](docs/spec.md) | Produto: por quê, jornadas, critérios de sucesso e fora do escopo |
| [`docs/spec-tecnica.md`](docs/spec-tecnica.md) | Rotas, formatos na tela e decisões técnicas P1 a P8 |
| [`docs/plano.md`](docs/plano.md) | Tarefas e a ligação de cada critério ao teste |
| [`docs/revisao.md`](docs/revisao.md) | O que rejeitamos, corrigimos ou aceitamos do agente, e as decisões D1 em diante |
| [`docs/constituicao.md`](docs/constituicao.md) | Princípios que nenhuma mudança pode quebrar |
| [`docs/prototipo/`](docs/prototipo/index.html) | Protótipo em HTML |
| [`docs/teste-de-clique.md`](docs/teste-de-clique.md) | Roteiro do teste com usuário |
| [`docs/apresentacao.md`](docs/apresentacao.md) | Roteiro da apresentação |
| [`CLAUDE.md`](CLAUDE.md) | Regras de trabalho e contrato entre front-end e back-end |

---

## Explicação: por que é assim

### Fechar o turno, e não avisar na hora da corrida

A ideia ideal seria avisar na tela, no momento da oferta, se a corrida compensa. Mas isso exige um app Android que lê a tela de outros apps, e no meio de uma entrega ninguém para para digitar valor e km. Por isso, o FechaTurno é usado com calma no fim do dia e ensina com o tempo quais turnos e corridas valem a pena ([`revisao.md`](docs/revisao.md), "Rejeitado" 2).

### Manutenção entra na conta, por km

Sem o desgaste, o lucro fica inflado. Numa moto de motoboy, a lista pronta estima cerca de R$ 0,27 por km de manutenção, contra R$ 0,15 de gasolina ([spec](docs/spec.md), "Por quê").

O custo é por km, e não por semana. Por semana, uma semana fraca pagaria o mesmo desgaste de uma cheia; por km, o custo acompanha o uso ([design](docs/design.md), alternativa 3). Na tela, ele aparece "a cada 100 km", porque R$ 0,12 por km é pequeno demais para ler (D16).

### Dinheiro em `Decimal`

Com `float`, 0,1 + 0,2 não dá 0,3, e o caso "igual ao mínimo conta como atingiu" poderia falhar por um erro de arredondamento. Todo valor em dinheiro é `Decimal`, arredondado para 2 casas só no resultado. O veredito compara o valor que aparece na tela, para a tela nunca dizer "R$ 1,85, abaixo de R$ 1,85" ([design](docs/design.md), alternativa 2).

### O turno guarda uma cópia do perfil

Se você mudar o preço da gasolina amanhã, os turnos de ontem continuam com a gasolina de ontem. O histórico é o registro do que aconteceu, e sem isso não daria para comparar um mês com outro (PRD, premissa 6).

### O cálculo fica no servidor

Toda conta é feita em Python, em funções puras, testadas com pytest. O JavaScript entrou só como extra, para os botões dos turnos do dia, as linhas de aplicativo e o tutorial guiado. Ele não calcula nada que seja salvo, e o app funciona igual sem ele ([design](docs/design.md), seção 4; D22).

### Total por aplicativo, e não integração

iFood, 99 e Uber não dão acesso aberto aos dados do entregador. Lançar 30 corridas uma a uma é inviável. Por isso, você informa o total de cada aplicativo e em quantas corridas, e o app compara quanto cada um paga por corrida (D18).

O R$ por hora não é comparado por aplicativo, porque a pessoa alterna entre apps no mesmo turno.

### Simples de propósito

O app roda numa máquina, num processo, com SQLite e duas dependências. Ele não foi feito para muitos usuários ao mesmo tempo nem para ser publicado na internet ([design](docs/design.md), *Não objetivos*). Em troca, a dupla consegue explicar cada parte.

---

## Créditos

- Fonte **Barlow** (licença OFL) e ícones **Tabler** (licença MIT), servidos pelo próprio app (D11).
- Desenvolvido com o Claude (Anthropic) como agente. O que aceitamos, corrigimos ou rejeitamos dele está no [`revisao.md`](docs/revisao.md).
