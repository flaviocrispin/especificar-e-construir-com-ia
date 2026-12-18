# Organizador de Prazos da Faculdade

Junta num só lugar as entregas que estão espalhadas entre SIGAA, Moodle, Classroom e grupos de WhatsApp, e responde em poucos segundos à pergunta **"o que eu preciso entregar agora?"**.

```
2 atrasadas, 1 para hoje

ATRASADAS
  #1 [Cálculo II] Lista 3, 07/12 às 23:59, venceu há 1 dia
  #2 [Física I] Relatório 1, 08/12 às 09:00, venceu há 1 hora

HOJE
  #3 [Português] Resumo, até 18:00

PRÓXIMOS 7 DIAS
  #4 [Algoritmos] Seminário, 12/12 às 23:59, em 4 dias
```

Os horários são sempre os da Bahia. A aplicação funciona no terminal e não precisa de internet nem de conta.

## 1. O que você precisa

- **Python 3.10 ou mais novo.** Para conferir, abra o terminal e digite `python --version`.
- **Mais nada.** A aplicação usa só o que já vem com o Python.

> **No Windows:** se `python` abrir a Microsoft Store ou não for encontrado, use **`py`** no lugar de `python` em todos os comandos deste README (por exemplo, `py -m prazos`). O `py` vem junto com o instalador do Python do python.org.

## 2. Como baixar e abrir a pasta

Baixe o repositório (botão **Code → Download ZIP** no GitHub, ou `git clone`) e, no terminal, entre na pasta do projeto:

```
cd mariaclara-e-celso/projeto-final
```

**Todos os comandos abaixo são digitados dentro dessa pasta.**

## 3. Como usar

### Ver o que está pendente

```
python -m prazos
```

Mostra o resumo e três grupos: **Atrasadas**, **Hoje** e **Próximos 7 dias**. Um grupo vazio não aparece. Se não houver nada pendente, aparece "Nenhuma entrega pendente nos próximos 7 dias."

### Concluir uma entrega

Use o número que aparece na visão (o `#3`, por exemplo):

```
python -m prazos concluir 3
```

A entrega sai da visão e do resumo, mas não é apagada: continua guardada como concluída.

### Registrar uma entrega

Informe a matéria, o título e a data e, se quiser, o horário:

```
python -m prazos registrar "Cálculo II" "Lista 3" 12/12/2026 --hora 18:00
python -m prazos registrar "Cálculo II" "Prova 2" 20/12
```

```
Entrega registrada: #7 [Cálculo II] Prova 2, 20/12 às 23:59
Vence daqui a 12 dias; aparecerá na visão a partir de 13/12.
```

- Use aspas quando a matéria ou o título tiverem espaço.
- Sem `--hora`, o prazo vale até 23:59.
- Sem o ano, vale a próxima vez que a data chegar: em dezembro, "03/01" é janeiro do ano seguinte.
- A confirmação avisa quando o prazo já passou, ou quando ele ainda está longe e por isso não aparece na visão.
- A mesma entrega (mesma matéria, título, data e horário) não é registrada duas vezes. Maiúsculas e acentos não fazem diferença.

### Modo interativo

```
python -m prazos interativo
```

Mostra a tela de abertura e o prompt `prazos>`. Ali você digita só os comandos, sem `python -m prazos` na frente:

```
prazos> ver
prazos> concluir 3
prazos> registrar "Cálculo II" "Prova 2" 20/12 --hora 18:00
prazos> sair
```

Um erro mostra a mensagem, e o prompt continua. Para sair, digite `sair` (ou aperte Ctrl+C). As opções `--agora`, `--arquivo` e `--debug` digitadas ao abrir o modo valem para todos os comandos do prompt.

### Ajuda

```
python -m prazos --help
python -m prazos registrar --help
```

## 4. Onde ficam as entregas

No arquivo `prazos.json`, dentro desta pasta. Ele é criado na primeira vez que você registra uma entrega e fica só no seu computador: ele não vai para o Git.

Se esse arquivo for estragado (por exemplo, editado à mão com um erro), a aplicação avisa, mostra o caminho dele e **não o altera**. Abra-o num editor de texto para corrigir.

## 5. Quando algo dá errado

Toda mensagem diz o que aconteceu e o que fazer. Exemplos:

| Mensagem | O que fazer |
| :--- | :--- |
| `Entrega #9 não encontrada. Veja os números na visão: python -m prazos` | Rode `python -m prazos` e use um número que aparece lá. |
| `Entrega #3 já está concluída.` | Nada: ela já saiu da visão. |
| `Data inválida: "30/02/2026". Use DD/MM/AAAA ou DD/MM, ...` | Confira o dia e o mês e escreva com dois dígitos, por exemplo `08/12`. |
| `Horário inválido: "18h". Use HH:MM, ...` | Escreva `--hora 18:00`. |
| `Essa entrega já está registrada (#3).` | Nada: ela já está na lista com esse número. |
| `A matéria não pode ficar em branco.` | Informe a matéria entre aspas, por exemplo `"Cálculo II"`. |
| `Faltou informar o número da entrega. Exemplos no README.` | Escreva o número depois de `concluir`, por exemplo `concluir 3`. |
| `Comando desconhecido: "apagar". ...` | Os comandos são `registrar` e `concluir`. Sem comando, a aplicação mostra a visão. |
| `Não foi possível ler o arquivo de entregas: ...` | O arquivo mostrado está estragado. Corrija-o num editor de texto. |

## 6. Para a demonstração e para quem desenvolve

### Opções

Valem em qualquer comando, antes ou depois dele:

| Opção | O que faz |
| :--- | :--- |
| `--agora "DD/MM/AAAA HH:MM"` | Finge que agora é essa data e hora, no horário da Bahia. A visão fica sempre igual, em qualquer dia real. |
| `--arquivo CAMINHO` | Usa outro arquivo de entregas no lugar do `prazos.json`. |
| `--debug` | Depois da mensagem de erro, mostra também o erro técnico completo (traceback). |

### Roteiro da demonstração

O arquivo `demo/roteiro.json` tem entregas fictícias. Como `concluir` grava no arquivo, faça a demonstração numa **cópia**, para o roteiro original continuar igual:

```
# Windows (PowerShell)
Copy-Item demo/roteiro.json demo.json

# macOS e Linux
cp demo/roteiro.json demo.json
```

Depois, abra o modo interativo com o "agora" fixo e a cópia. Ele começa na tela de abertura:

```
python -m prazos --agora "08/12/2026 10:00" --arquivo demo.json interativo
```

E digite no prompt os 5 passos:

```
prazos> ver
prazos> concluir 1
prazos> ver
prazos> registrar "Cálculo II" "Prova 2" 20/12
prazos> registrar "Física I" "Lista 5" 30/02/2026
prazos> sair
```

O resumo começa em "2 atrasadas, 1 para hoje" e, depois de concluir a #1, passa para "1 atrasada, 1 para hoje". A Prova 2 é registrada como #7, com o aviso de que vence daqui a 12 dias. A data 30/02/2026 é recusada, e nada é gravado. Para recomeçar, copie o roteiro de novo. O `demo.json` não vai para o Git.

Os mesmos passos também funcionam como comandos avulsos, por exemplo `python -m prazos --agora "08/12/2026 10:00" --arquivo demo.json concluir 1`. O arquivo `demo/abertura.txt` tem o roteiro em forma de tela, para mostrar com `Get-Content -Encoding UTF8 demo/abertura.txt` (Windows) ou `cat demo/abertura.txt` (macOS e Linux).

### Testes

Os testes usam o pytest, que só é preciso para desenvolver:

```
python -m pip install pytest
python -m pytest -q
```

Cada critério de aceite das specs (`../docs/spec.md` e `../docs/spec-002.md`) tem pelo menos um teste, com o número do critério no nome.

## 7. Por que é assim

As decisões completas, com as alternativas descartadas, estão em `../docs/design.md`.

**O "agora" vem de fora.** As regras de prazo recebem o "agora" como parâmetro, e só a linha de comando (`prazos/cli.py`) lê o relógio do computador. Assim, um teste fixa o "agora" em 08/12/2026 às 10:00 e sempre dá o mesmo resultado, em qualquer dia em que rodar. A opção `--agora` faz o mesmo na demonstração.

**O fuso é o da Bahia, fixo em UTC−3.** Os prazos das disciplinas são dados no horário da Bahia, e o PRD fixa esse horário. O "agora" é convertido para esse horário antes de decidir o que é "hoje", então a visão não muda se o computador estiver noutro fuso. O deslocamento é fixo porque o Brasil não tem horário de verão desde 2019, e o `zoneinfo` exigiria instalar o pacote `tzdata` no Windows.

**As entregas ficam num arquivo JSON.** É texto: dá para abrir, ler e consertar num editor, e o roteiro da demonstração foi escrito à mão. O Python já lê JSON sem instalar nada. O SQLite também viria com o Python, mas é um arquivo binário, e para algumas dezenas de entregas seria complexidade sem ganho. Cada gravação vai primeiro para um arquivo temporário e só depois substitui o original, então uma interrupção nunca deixa o arquivo pela metade.

**Como o código está dividido:**

| Arquivo | O que faz |
| :--- | :--- |
| `prazos/modelo.py` | A entrega e a conversão de e para o JSON |
| `prazos/datas.py` | O fuso da Bahia e a leitura de datas e horários |
| `prazos/agrupamento.py` | A visão: separa em atrasadas, hoje e próximos 7 dias, ordena e monta o texto |
| `prazos/operacoes.py` | Registrar e concluir, sem ler nem gravar arquivo |
| `prazos/armazenamento.py` | Ler e gravar o arquivo de entregas |
| `prazos/cli.py` | Os comandos, o modo interativo, o relógio e as mensagens de erro |

Só os dois últimos leem o relógio, o teclado ou o disco. Os outros são funções que recebem tudo o que usam, e por isso são testadas sem arquivo e sem relógio.
