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

> **Em construção.** O comando `registrar` ainda não está disponível nesta versão. Por enquanto, ele responde que ainda não está disponível.

Quando estiver pronto, ele vai funcionar assim:

```
python -m prazos registrar "Cálculo II" "Lista 3" 12/12/2026 --hora 23:59
python -m prazos registrar "Cálculo II" "Lista 3" 12/12
```

Use aspas quando a matéria ou o título tiverem espaço. Sem `--hora`, o prazo vale até 23:59. Sem o ano, vale a próxima vez que a data chegar.

### Ajuda

```
python -m prazos --help
python -m prazos concluir --help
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

Depois:

```
python -m prazos --agora "08/12/2026 10:00" --arquivo demo.json
python -m prazos --agora "08/12/2026 10:00" --arquivo demo.json concluir 1
python -m prazos --agora "08/12/2026 10:00" --arquivo demo.json
```

O resumo começa em "2 atrasadas, 1 para hoje" e, depois de concluir a #1, passa para "1 atrasada, 1 para hoje". Para recomeçar, copie o roteiro de novo. O `demo.json` não vai para o Git.

### Testes

Os testes usam o pytest, que só é preciso para desenvolver:

```
python -m pip install pytest
python -m pytest -q
```

Cada critério de aceite das specs (`../docs/spec.md` e `../docs/spec-002.md`) tem pelo menos um teste, com o número do critério no nome.
